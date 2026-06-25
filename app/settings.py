from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    socrata_domain: str = Field(
        default="https://www.datos.gov.co",
        validation_alias="SOCRATA_DOMAIN",
    )
    dataset_id: str = Field(default="qpck-vajt", validation_alias="SOCRATA_DATASET_ID")
    socrata_app_token: str | None = Field(
        default=None,
        validation_alias="SOCRATA_APP_TOKEN",
    )
    default_limit: int = Field(default=100, validation_alias="SOCRATA_DEFAULT_LIMIT")
    max_limit: int = Field(default=5000, validation_alias="SOCRATA_MAX_LIMIT")
    user_agent: str = "DatosAbiertosBackend/1.0"

    @property
    def base_domain(self) -> str:
        return self.socrata_domain.rstrip("/")

    @property
    def resource_rows_url(self) -> str:
        return f"{self.base_domain}/resource/{self.dataset_id}.json"

    @property
    def view_metadata_url(self) -> str:
        return f"{self.base_domain}/api/views/{self.dataset_id}"

    @property
    def view_query_url(self) -> str:
        return f"{self.base_domain}/api/v3/views/{self.dataset_id}/query.json"

    @property
    def export_csv_url(self) -> str:
        return f"{self.base_domain}/api/v3/views/{self.dataset_id}/export.csv?accessType=DOWNLOAD"

    @property
    def public_page_url(self) -> str:
        return f"{self.base_domain}/d/{self.dataset_id}"

    def for_dataset(self, dataset_id: str | None = None) -> "Settings":
        return self.model_copy(update={"dataset_id": dataset_id or self.dataset_id})

    def request_headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/json",
            "User-Agent": self.user_agent,
        }
        if self.socrata_app_token:
            headers["X-App-Token"] = self.socrata_app_token
        return headers


@lru_cache
def get_settings() -> Settings:
    return Settings()
