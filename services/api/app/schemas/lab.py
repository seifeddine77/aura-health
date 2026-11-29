import uuid
from datetime import datetime, date
from typing import Optional, List, Dict, Any, Literal, Union
from pydantic import BaseModel, ConfigDict


MarkerStatus = Literal["low", "normal", "high", "unknown"]


class LabResultBase(BaseModel):
    marker_code: str
    marker_name: str
    value: Optional[float] = None
    unit: str = ""
    ref_low: Optional[float] = None
    ref_high: Optional[float] = None
    status: MarkerStatus = "normal"
    user_corrected: bool = False


class LabResultUpdate(BaseModel):
    value: Optional[float] = None
    unit: Optional[str] = None
    ref_low: Optional[float] = None
    ref_high: Optional[float] = None
    status: Optional[MarkerStatus] = None


class LabResultResponse(LabResultBase):
    id: Union[uuid.UUID, str]
    report_id: Union[uuid.UUID, str]

    model_config = ConfigDict(from_attributes=True)


class LabReportResponse(BaseModel):
    id: Union[uuid.UUID, str]
    user_id: Union[uuid.UUID, str]
    file_path: str
    report_date: Optional[date] = None
    status: str
    raw_extraction: Dict[str, Any] = {}
    results: List[LabResultResponse] = []
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExtractedBiomarker(BaseModel):
    marker_code: str
    marker_name: str
    value: Optional[float] = None
    unit: str = ""
    ref_low: Optional[float] = None
    ref_high: Optional[float] = None
    status: MarkerStatus = "normal"
    explanation: str = ""


class LabExtractionOutput(BaseModel):
    report_date: Optional[str] = None
    patient_name_detected: Optional[str] = None  # for sanitization verification
    lab_name: Optional[str] = None
    biomarkers: List[ExtractedBiomarker]
    summary_plain_language: str
    modern_perspective: str
    traditional_tcm_perspective: str
    suggested_follow_up: List[str]
    questions_for_doctor: List[str]
