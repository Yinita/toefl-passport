#!/usr/bin/env python3
"""Serve the local practice site to this computer and phones on the same LAN.

Usage: python3 serve.py [--port 8000] [--bind 0.0.0.0]
Uses only Python's standard library. Supports single byte ranges for audio seeking.
"""
from datetime import timezone
from email.utils import parsedate_to_datetime
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import os
import re

DIST = Path(__file__).resolve().parent / "dist"


class RangeRequestHandler(SimpleHTTPRequestHandler):
    """Static-file handler with bounded, single-range GET and HEAD responses."""

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def send_head(self):
        self._byte_range = None
        value = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not value or not os.path.isfile(path):
            return super().send_head()
        # Unknown range units can be ignored; multipart ranges are unsupported.
        if not value.lower().startswith("bytes="):
            return super().send_head()
        try:
            source = open(path, "rb")
        except OSError:
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return None
        stat = os.fstat(source.fileno())
        size = stat.st_size
        # A stale/unknown validator means the client must receive the whole file.
        if_range = self.headers.get("If-Range")
        if if_range:
            try:
                validator = parsedate_to_datetime(if_range)
                if validator.tzinfo is None:
                    validator = validator.replace(tzinfo=timezone.utc)
                matches = int(stat.st_mtime) <= int(validator.timestamp())
            except (TypeError, ValueError, OverflowError):
                matches = False
            if not matches:
                source.close()
                return super().send_head()
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", value.strip(), re.IGNORECASE)
        try:
            if not match or not any(match.groups()) or size == 0:
                raise ValueError("Unsupported or empty byte range")
            first, last = match.groups()
            if first:
                start = int(first)
                end = min(int(last), size - 1) if last else size - 1
                if start >= size or end < start:
                    raise ValueError("Unsatisfiable byte range")
            else:
                suffix = int(last)
                if suffix <= 0:
                    raise ValueError("Unsatisfiable suffix range")
                start, end = max(0, size - suffix), size - 1
        except (ValueError, OverflowError):
            source.close()
            self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        self._byte_range = start, end
        source.seek(start)
        self.send_response(HTTPStatus.PARTIAL_CONTENT)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        self.end_headers()
        return source

    def copyfile(self, source, outputfile):
        try:
            if self._byte_range is None:
                return super().copyfile(source, outputfile)
            start, end = self._byte_range
            remaining = end - start + 1
            while remaining > 0:
                block = source.read(min(64 * 1024, remaining))
                if not block:
                    break
                outputfile.write(block)
                remaining -= len(block)
        except (BrokenPipeError, ConnectionResetError):
            # A phone may cancel its audio download when the user changes tasks.
            return


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--bind", default="0.0.0.0")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("--port must be between 0 and 65535")
    handler = partial(RangeRequestHandler, directory=str(DIST))
    try:
        server = ThreadingHTTPServer((args.bind, args.port), handler)
    except OSError as error:
        parser.exit(1, f"Cannot start server: {error}\n")
    server.daemon_threads = True
    print(f"Practice site: http://127.0.0.1:{server.server_port}/toefl-passport.html", flush=True)
    print(f"Serving {DIST} on {args.bind}:{server.server_port}; press Ctrl+C to stop.", flush=True)
    if args.bind == "0.0.0.0":
        print("Phone: use this computer's LAN IP address with the same port, on the same Wi-Fi.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
