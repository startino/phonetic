import base64
import json
import queue
import threading
from typing import Optional
from urllib.parse import quote

import numpy as np
from websockets.sync.client import connect

from .log import log as _log


_END = object()
_CANCEL = object()
_FINISH_TIMEOUT_SECONDS = 15.0
_IDLE_RECEIVE_TIMEOUT_SECONDS = 0.02
_ACTIVE_RECEIVE_TIMEOUT_SECONDS = 0.001


class RealtimeSession:
    def __init__(self, model: str, api_key: str, sample_rate: int) -> None:
        if not model.strip():
            raise ValueError("A realtime transcription model is required")
        if not api_key.strip():
            raise ValueError("A Mistral API key is required")
        if sample_rate <= 0:
            raise ValueError("The sample rate must be positive")

        self.model = model.strip()
        self.sample_rate = int(sample_rate)
        self._api_key = api_key.strip()
        self._audio: "queue.Queue[object]" = queue.Queue()
        self._done = threading.Event()
        self._cancel_requested = threading.Event()
        self._state_lock = threading.Lock()
        self._finishing = False
        self._cancelled = False
        self._result = ""
        self._error: Optional[str] = None
        self._websocket = None
        self._thread = threading.Thread(
            target=self._run,
            name="phonetic-realtime",
            daemon=True,
        )
        self._thread.start()
        _log(
            f"realtime: starting model={self.model!r} "
            f"sample_rate={self.sample_rate}"
        )

    def feed(self, frame: np.ndarray) -> None:
        with self._state_lock:
            if self._finishing or self._cancelled or self._error:
                return
        self._audio.put_nowait(frame)

    def finish(self) -> str:
        with self._state_lock:
            if self._cancelled:
                raise RuntimeError("Realtime transcription was cancelled")
            if not self._finishing:
                self._finishing = True
                self._audio.put_nowait(_END)

        if not self._done.wait(_FINISH_TIMEOUT_SECONDS):
            self.cancel()
            raise TimeoutError("Realtime transcription did not finish within 15 seconds")
        if self._error:
            raise RuntimeError(self._error)
        return self._result

    def cancel(self) -> None:
        with self._state_lock:
            if self._cancelled:
                return
            self._cancelled = True
            self._cancel_requested.set()
            self._audio.put_nowait(_CANCEL)
            websocket = self._websocket
        if websocket is not None:
            try:
                websocket.close()
            except Exception as exc:
                _log(f"realtime: cancel close failed error={exc!r}")
        self._done.wait(1.0)

    def _run(self) -> None:
        url = (
            "wss://api.mistral.ai/v1/audio/transcriptions/realtime?model="
            f"{quote(self.model, safe='')}"
        )
        headers = {"Authorization": f"Bearer {self._api_key}"}
        websocket = None
        sent_chunks = 0
        sent_bytes = 0
        try:
            websocket = connect(
                url,
                additional_headers=headers,
                open_timeout=10,
                close_timeout=2,
            )
            with self._state_lock:
                self._websocket = websocket
            if self._cancel_requested.is_set():
                return
            created = self._receive_event(websocket, 10.0)
            if self._cancel_requested.is_set():
                return
            if created.get("type") != "session.created":
                raise RuntimeError(
                    self._event_error(created, "Realtime session was not created")
                )
            websocket.send(
                json.dumps(
                    {
                        "type": "session.update",
                        "session": {
                            "audio_format": {
                                "encoding": "pcm_s16le",
                                "sample_rate": self.sample_rate,
                            },
                            "target_streaming_delay_ms": 480,
                        },
                    }
                )
            )
            updated = self._receive_event(websocket, 10.0)
            if self._cancel_requested.is_set():
                return
            if updated.get("type") != "session.updated":
                raise RuntimeError(
                    self._event_error(updated, "Realtime session was not configured")
                )
            _log("realtime: session configured")

            ending = False
            while True:
                if self._cancel_requested.is_set():
                    _log(
                        f"realtime: cancelled chunks={sent_chunks} bytes={sent_bytes}"
                    )
                    return

                sent_audio = False
                while not self._cancel_requested.is_set():
                    try:
                        item = self._audio.get_nowait()
                    except queue.Empty:
                        break

                    if item is _CANCEL:
                        self._cancel_requested.set()
                        break
                    if item is _END:
                        websocket.send(json.dumps({"type": "input_audio.end"}))
                        ending = True
                        _log(
                            f"realtime: ending chunks={sent_chunks} bytes={sent_bytes}"
                        )
                        break

                    pcm = self._to_pcm(item)
                    if not pcm:
                        continue
                    websocket.send(
                        json.dumps(
                            {
                                "type": "input_audio.append",
                                "audio": base64.b64encode(pcm).decode("ascii"),
                            }
                        )
                    )
                    sent_chunks += 1
                    sent_bytes += len(pcm)
                    sent_audio = True

                if self._cancel_requested.is_set():
                    _log(
                        f"realtime: cancelled chunks={sent_chunks} bytes={sent_bytes}"
                    )
                    return

                try:
                    event = self._receive_event(
                        websocket,
                        _ACTIVE_RECEIVE_TIMEOUT_SECONDS
                        if sent_audio
                        else _IDLE_RECEIVE_TIMEOUT_SECONDS,
                    )
                except TimeoutError:
                    continue

                event_type = event.get("type")
                if event_type == "transcription.done":
                    if not ending or not isinstance(event.get("text"), str):
                        raise RuntimeError("The live session ended without a final transcript")
                    self._result = event["text"]
                    self._done.set()
                    _log(
                        f"realtime: done chars={len(self._result)} "
                        f"chunks={sent_chunks} bytes={sent_bytes}"
                    )
                    return
                if event_type == "error":
                    raise RuntimeError(self._event_error(event, "Realtime API error"))
        except Exception as exc:
            message = str(exc).replace(self._api_key, "[redacted]")
            if not self._cancel_requested.is_set():
                self._error = f"Realtime transcription failed: {message}"
                _log(f"realtime: failed error={message!r}")
        finally:
            if websocket is not None:
                try:
                    websocket.close()
                except Exception as exc:
                    _log(f"realtime: close failed error={exc!r}")
            with self._state_lock:
                self._websocket = None
            self._api_key = ""
            self._done.set()

    @staticmethod
    def _receive_event(websocket, timeout: float) -> dict:
        event = json.loads(websocket.recv(timeout=timeout))
        if not isinstance(event, dict):
            raise RuntimeError("Realtime API returned an invalid event")
        return event

    @staticmethod
    def _event_error(event: dict, fallback: str) -> str:
        error = event.get("error")
        if isinstance(error, dict) and error.get("message"):
            return str(error["message"])
        return fallback

    @staticmethod
    def _to_pcm(frame: object) -> bytes:
        audio = np.asarray(frame, dtype=np.float32)
        if audio.ndim == 2:
            audio = audio.mean(axis=1)
        elif audio.ndim != 1:
            raise ValueError("Realtime audio must be a vector or frame matrix")
        if audio.size == 0:
            return b""
        finite = np.nan_to_num(audio, nan=0.0, posinf=1.0, neginf=-1.0)
        return (
            (np.clip(finite, -1.0, 1.0) * 32767.0)
            .astype("<i2")
            .tobytes()
        )
