from collections import defaultdict
import pickle
import random
from pathlib import Path

from ml.scheduling.environment import (
    SchedulingAction,
    SchedulingState,
)


class QLearningScheduler:
    """
    Lightweight tabular Q-learning policy for scheduling decisions.

    The policy is dependency-free and can be persisted as a model
    artifact for production inference.
    """

    def __init__(
        self,
        *,
        learning_rate: float = 0.1,
        discount_factor: float = 0.95,
        exploration_rate: float = 1.0,
        exploration_decay: float = 0.995,
        minimum_exploration_rate: float = 0.05,
        random_seed: int = 42,
    ):
        if not 0 < learning_rate <= 1:
            raise ValueError(
                "learning_rate must be between 0 and 1"
            )

        if not 0 <= discount_factor <= 1:
            raise ValueError(
                "discount_factor must be between 0 and 1"
            )

        if not 0 <= exploration_rate <= 1:
            raise ValueError(
                "exploration_rate must be between 0 and 1"
            )

        if not 0 < exploration_decay <= 1:
            raise ValueError(
                "exploration_decay must be between 0 and 1"
            )

        if not 0 <= minimum_exploration_rate <= 1:
            raise ValueError(
                "minimum_exploration_rate must be between 0 and 1"
            )

        self.learning_rate = learning_rate
        self.discount_factor = discount_factor
        self.exploration_rate = exploration_rate
        self.exploration_decay = exploration_decay
        self.minimum_exploration_rate = (
            minimum_exploration_rate
        )

        self._random = random.Random(random_seed)

        self.q_table: dict[
            tuple,
            dict[SchedulingAction, float],
        ] = defaultdict(dict)

    @staticmethod
    def _priority_bucket(priority: float) -> str:
        if priority >= 0.75:
            return "HIGH"

        if priority >= 0.40:
            return "MEDIUM"

        return "LOW"

    @staticmethod
    def _age_bucket(case_age_days: float) -> str:
        if case_age_days >= 720:
            return "VERY_OLD"

        if case_age_days >= 360:
            return "OLD"

        if case_age_days >= 180:
            return "AGING"

        return "NEW"

    @staticmethod
    def _remaining_bucket(
        predicted_remaining_days: float,
    ) -> str:
        if predicted_remaining_days >= 360:
            return "VERY_LONG"

        if predicted_remaining_days >= 180:
            return "LONG"

        if predicted_remaining_days >= 60:
            return "MEDIUM"

        return "SHORT"

    @staticmethod
    def _hearing_bucket(hearing_count: int) -> str:
        if hearing_count >= 10:
            return "HIGH"

        if hearing_count >= 4:
            return "MODERATE"

        return "LOW"

    @staticmethod
    def _workload_bucket(workload_minutes: int) -> str:
        if workload_minutes >= 360:
            return "HIGH"

        if workload_minutes >= 180:
            return "MEDIUM"

        return "LOW"

    @classmethod
    def state_key(
        cls,
        state: SchedulingState,
    ) -> tuple:
        """
        Convert continuous scheduling state into compact semantic
        buckets suitable for tabular Q-learning.

        This avoids excessive state fragmentation while preserving
        the scheduling characteristics that materially affect policy
        decisions.
        """

        return (
            cls._priority_bucket(state.priority),
            cls._age_bucket(state.case_age_days),
            cls._remaining_bucket(
                state.predicted_remaining_days
            ),
            cls._hearing_bucket(
                state.hearing_count
            ),
            cls._workload_bucket(
                state.judge_workload_minutes
            ),
            cls._workload_bucket(
                state.courtroom_workload_minutes
            ),
            state.slot_index,
        )

    def choose_action(
        self,
        *,
        state: SchedulingState,
        actions: list[SchedulingAction],
        training: bool = False,
    ) -> SchedulingAction:
        if not actions:
            raise ValueError(
                "At least one scheduling action is required"
            )

        key = self.state_key(state)

        if training and (
            self._random.random()
            < self.exploration_rate
        ):
            return self._random.choice(actions)

        values = {
            action: self.q_table[key].get(
                action,
                0.0,
            )
            for action in actions
        }

        max_value = max(values.values())

        best_actions = [
            action
            for action, value in values.items()
            if value == max_value
        ]

        return self._random.choice(best_actions)

    def has_learned_actions(
        self,
        *,
        state: SchedulingState,
        actions: list[SchedulingAction],
    ) -> bool:
        if not actions:
            return False

        key = self.state_key(state)

        return any(
            action in self.q_table.get(key, {})
            for action in actions
        )

    def update(
        self,
        *,
        state: SchedulingState,
        action: SchedulingAction,
        reward: float,
        next_state: SchedulingState | None = None,
        next_actions: list[SchedulingAction] | None = None,
    ) -> None:
        state_key = self.state_key(state)

        current_value = self.q_table[state_key].get(
            action,
            0.0,
        )

        future_value = 0.0

        if next_state is not None and next_actions:
            next_key = self.state_key(next_state)

            future_value = max(
                (
                    self.q_table[next_key].get(
                        next_action,
                        0.0,
                    )
                    for next_action in next_actions
                ),
                default=0.0,
            )

        target = reward + (
            self.discount_factor
            * future_value
        )

        self.q_table[state_key][action] = (
            current_value
            + self.learning_rate
            * (target - current_value)
        )

    def decay_exploration(self) -> None:
        self.exploration_rate = max(
            self.minimum_exploration_rate,
            self.exploration_rate
            * self.exploration_decay,
        )

    def save(self, path: str | Path) -> None:
        path = Path(path)
        path.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        with path.open("wb") as file:
            pickle.dump(
                {
                    "learning_rate": self.learning_rate,
                    "discount_factor": self.discount_factor,
                    "exploration_rate": (
                        self.exploration_rate
                    ),
                    "exploration_decay": (
                        self.exploration_decay
                    ),
                    "minimum_exploration_rate": (
                        self.minimum_exploration_rate
                    ),
                    "q_table": dict(self.q_table),
                },
                file,
            )

    @classmethod
    def load(
        cls,
        path: str | Path,
    ) -> "QLearningScheduler":
        path = Path(path)

        with path.open("rb") as file:
            data = pickle.load(file)

        scheduler = cls(
            learning_rate=data["learning_rate"],
            discount_factor=data["discount_factor"],
            exploration_rate=data[
                "exploration_rate"
            ],
            exploration_decay=data[
                "exploration_decay"
            ],
            minimum_exploration_rate=data[
                "minimum_exploration_rate"
            ],
        )

        scheduler.q_table = defaultdict(
            dict,
            data["q_table"],
        )

        return scheduler

    @property
    def learned_state_count(self) -> int:
        return len(self.q_table)