import queue
import sys
from typing import Callable, Optional

import numpy as np
import sounddevice as sd


class Recorder:
    def __init__(self, sample_rate: int, channels: int, device: Optional[int] = None) -> None:
        self.sample_rate = sample_rate
        self.channels = channels
        self.device = device
        self._q: "queue.Queue[np.ndarray]" = queue.Queue()
        self._stream: Optional[sd.InputStream] = None
        self._frames: list[np.ndarray] = []
        self.is_recording = False
        self._feed = None
        self._cb_logged = False
        self._peeked_frames = 0  # index into _frames already measured by peek_window_level

    def _callback(self, indata, frames, time_info, status):
        if status:
            print(status, file=sys.stderr)
        frame = indata.copy()
        self._q.put(frame)
        if self._feed is not None:
            self._feed(frame)
        if not self._cb_logged:
            print(f"[recorder] first callback: frames={frames}, shape={indata.shape}, "
                  f"qsize={self._q.qsize()}")
            self._cb_logged = True

    def start(self, on_open: Optional[Callable[[int], Callable[[np.ndarray], None]]] = None) -> None:
        if self.is_recording:
            return
        self._frames.clear()
        self._peeked_frames = 0
        self._q = queue.Queue()
        self._cb_logged = False
        try:
            self._stream = sd.InputStream(
                device=self.device, channels=self.channels, dtype="float32", callback=self._callback
            )
        except Exception as e:
            if self.device is None:
                raise
            print(f"[recorder] device {self.device} failed: {e}, retrying with system default", file=sys.stderr)
            self.device = None
            self._stream = sd.InputStream(
                channels=self.channels, dtype="float32", callback=self._callback
            )
        try:
            self.sample_rate = int(self._stream.samplerate)
            self._feed = on_open(self.sample_rate) if on_open else None
            self._stream.start()
        except Exception:
            self._stream.close()
            self._stream = None
            self._feed = None
            raise
        self.is_recording = True

    def peek_level(self) -> float:
        """Check peak amplitude of audio captured so far without stopping.

        Drains the internal queue into the frame buffer (same as stop() does)
        so frames are not lost.  Returns 0.0 if no frames yet.

        LATENT COUPLING: peek_window_level() maintains the `_peeked_frames`
        cursor and assumes ONLY it (not peek_level) is called during an active
        recording. Both drain `_q` into `_frames`, so interleaving peek_level
        here would advance `_frames` without moving the cursor, silently
        widening the next peek_window_level() window. Do not call both on a live
        recording; the monitor uses peek_window_level exclusively.
        """
        if not self.is_recording:
            return 0.0
        while not self._q.empty():
            try:
                self._frames.append(self._q.get_nowait())
            except queue.Empty:
                break
        if not self._frames:
            print(f"[recorder] peek_level: no frames yet (qsize={self._q.qsize()}, cb_fired={self._cb_logged})")
            return 0.0
        audio = np.concatenate(self._frames, axis=0)
        peak = float(np.max(np.abs(audio)))
        print(f"[recorder] peek_level: frames={len(self._frames)}, samples={audio.shape[0]}, peak={peak:.6f}")
        return peak

    def peek_window_level(self) -> float:
        # ADR 0003
        if not self.is_recording:
            return 0.0
        while not self._q.empty():
            try:
                self._frames.append(self._q.get_nowait())
            except queue.Empty:
                break
        new = self._frames[self._peeked_frames:]
        self._peeked_frames = len(self._frames)
        if not new:
            print(f"[recorder] peek_window_level: no new frames "
                  f"(qsize={self._q.qsize()}, total_frames={len(self._frames)}, "
                  f"cb_fired={self._cb_logged})")
            return 0.0
        audio = np.concatenate(new, axis=0)
        peak = float(np.max(np.abs(audio)))
        print(f"[recorder] peek_window_level: new_frames={len(new)}, "
              f"samples={audio.shape[0]}, peak={peak:.6f}")
        return peak

    def stop(self) -> np.ndarray:
        if not self.is_recording:
            return np.empty((0, self.channels), dtype=np.float32)
        assert self._stream is not None
        self._stream.stop()
        self._stream.close()
        self._stream = None
        self._feed = None
        self.is_recording = False
        while not self._q.empty():
            try:
                self._frames.append(self._q.get_nowait())
            except queue.Empty:
                break
        if not self._frames:
            return np.empty((0, self.channels), dtype=np.float32)
        audio = np.concatenate(self._frames, axis=0)
        audio = np.clip(audio, -1.0, 1.0).astype(np.float32)
        # Diagnostic: audio buffer stats
        peak = float(np.max(np.abs(audio)))
        rms = float(np.sqrt(np.mean(audio ** 2)))
        print(f"[recorder] frames={len(self._frames)}, shape={audio.shape}, "
              f"dtype={audio.dtype}, peak={peak:.4f}, rms={rms:.6f}, "
              f"rate={self.sample_rate}Hz")
        return audio
