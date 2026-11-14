from dataclasses import dataclass


@dataclass(frozen=True)
class SchedulingState:
    priority: float
    case_age_days: float
    predicted_remaining_days: float
    hearing_count: int
    judge_workload_minutes: int
    courtroom_workload_minutes: int
    slot_index: int


@dataclass(frozen=True)
class SchedulingAction:
    slot_index: int
    judge_index: int
    courtroom_index: int


class SchedulingEnvironment:
    """
    Lightweight reinforcement-learning environment for judicial
    scheduling decisions.

    The environment does not persist or modify database state.
    Production scheduling constraints remain outside this environment.
    """

    def __init__(
        self,
        *,
        slot_count: int,
        judge_count: int,
        courtroom_count: int,
    ):
        if slot_count <= 0:
            raise ValueError("slot_count must be positive")
        if judge_count <= 0:
            raise ValueError("judge_count must be positive")
        if courtroom_count <= 0:
            raise ValueError("courtroom_count must be positive")

        self.slot_count = slot_count
        self.judge_count = judge_count
        self.courtroom_count = courtroom_count

    def get_actions(self) -> list[SchedulingAction]:
        return [
            SchedulingAction(
                slot_index=slot_index,
                judge_index=judge_index,
                courtroom_index=courtroom_index,
            )
            for slot_index in range(self.slot_count)
            for judge_index in range(self.judge_count)
            for courtroom_index in range(self.courtroom_count)
        ]

    @staticmethod
    def calculate_reward(
        *,
        state: SchedulingState,
        action: SchedulingAction,
        action_judge_workload: int,
        action_courtroom_workload: int,
    ) -> float:
        """
        Reward earlier scheduling and balanced resource utilization.

        Higher priority cases benefit more from earlier slots.
        Lower projected resource workload receives a positive reward.
        """

        priority_reward = state.priority * (
            1.0 / (1.0 + action.slot_index)
        )

        projected_workload = (
            action_judge_workload
            + action_courtroom_workload
        )

        workload_penalty = projected_workload / 1000.0

        return priority_reward - workload_penalty