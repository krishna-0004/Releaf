# app/services/document.py

from urllib.parse import urlparse


class DocumentService:
    """
    Request-level validation for ReLeaf documents.

    Network-level URL validation is performed by PDFService.
    """

    SUPPORTED_TYPES = frozenset(
        {
            "cto",
            "gst_certificate",
            "lab_report",
            "certificate_of_analysis",
        }
    )

    @classmethod
    def validate_document_type(
        cls,
        document_type: str,
    ) -> None:
        if (
            document_type
            not in cls.SUPPORTED_TYPES
        ):
            raise ValueError(
                "Unsupported document type."
            )

    @staticmethod
    def validate_document_id(
        document_id: str,
    ) -> None:
        if not isinstance(
            document_id,
            str,
        ):
            raise ValueError(
                "Document ID is required."
            )

        document_id = document_id.strip()

        if not document_id:
            raise ValueError(
                "Document ID is required."
            )

        if len(document_id) > 100:
            raise ValueError(
                "Document ID is too long."
            )

    @staticmethod
    def validate_url(
        document_url: str,
    ) -> None:
        if not isinstance(
            document_url,
            str,
        ):
            raise ValueError(
                "Document URL is required."
            )

        parsed = urlparse(
                document_url.strip()
            )

        if (
            parsed.scheme.lower() != "https"
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError(
                "Document URL must be a valid HTTPS URL."
            )

        if parsed.fragment:
            raise ValueError(
                "Document URL must not contain a fragment."
            )