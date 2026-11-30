"""
backend/src/api/v1/router.py
Backward-compatible re-export of the assembled pipeline.
"""

from src.api.v1.pipeline import api_v1_pipeline as api_v1_router

__all__ = ["api_v1_router"]
