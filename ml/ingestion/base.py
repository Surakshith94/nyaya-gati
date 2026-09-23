from abc import ABC, abstractmethod
from typing import Any


class DataSource(ABC):

    @abstractmethod
    def load(self) -> Any:
        """Load records from the external source."""
        raise NotImplementedError

    @abstractmethod
    def source_name(self) -> str:
        """Return the source identifier."""
        raise NotImplementedError