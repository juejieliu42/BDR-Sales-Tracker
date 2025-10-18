"""
Simple in-memory cache with TTL (Time To Live) support.
This provides Redis-like caching without requiring a Redis server.
"""
import time
from typing import Any, Optional
from threading import Lock


class InMemoryCache:
    """Thread-safe in-memory cache with TTL support."""

    def __init__(self):
        self._cache = {}
        self._lock = Lock()

    def get(self, key: str) -> Optional[Any]:
        """Get a value from cache if it exists and hasn't expired."""
        with self._lock:
            if key not in self._cache:
                return None

            value, expiry = self._cache[key]

            # Check if expired
            if expiry is not None and time.time() > expiry:
                del self._cache[key]
                return None

            return value

    def set(self, key: str, value: Any, ttl: int = 60):
        """
        Set a value in cache with TTL (time to live) in seconds.
        Default TTL is 60 seconds.
        """
        with self._lock:
            expiry = time.time() + ttl if ttl > 0 else None
            self._cache[key] = (value, expiry)

    def delete(self, key: str):
        """Delete a key from cache."""
        with self._lock:
            if key in self._cache:
                del self._cache[key]

    def delete_pattern(self, pattern: str):
        """Delete all keys matching a pattern (simple prefix match)."""
        with self._lock:
            keys_to_delete = [k for k in self._cache.keys() if k.startswith(pattern)]
            for key in keys_to_delete:
                del self._cache[key]

    def clear(self):
        """Clear all cache entries."""
        with self._lock:
            self._cache.clear()

    def cleanup_expired(self):
        """Remove all expired entries from cache."""
        with self._lock:
            current_time = time.time()
            expired_keys = [
                key for key, (_, expiry) in self._cache.items()
                if expiry is not None and current_time > expiry
            ]
            for key in expired_keys:
                del self._cache[key]


# Global cache instance
cache = InMemoryCache()
