from datetime import datetime
from pathlib import Path
import random

from ml.scheduling.environment import (
    SchedulingEnvironment,
    SchedulingState,
)
from ml.scheduling.q_learning import QLearningScheduler


MODEL_PATH = Path(
    "ml/models/scheduling/q_learning_scheduler.pkl"
)


def build_training_state(
    *,
    priority: float,
    case_age_days: float,
    predicted_remaining_days: float,
    hearing_count: int,
    judge_workload_minutes: int,
    courtroom_workload_minutes: int,
    slot_index: int,
) -> SchedulingState:
    return SchedulingState(
        priority=priority,
        case_age_days=case_age_days,
        predicted_remaining_days=predicted_remaining_days,
        hearing_count=hearing_count,
        judge_workload_minutes=judge_workload_minutes,
        courtroom_workload_minutes=(
            courtroom_workload_minutes
        ),
        slot_index=slot_index,
    )


def train(
    *,
    episodes: int = 50000,
    random_seed: int = 42,
) -> QLearningScheduler:
    """
    Train a lightweight tabular Q-learning scheduler.

    Training deliberately samples production-shaped scheduling states
    so the persisted policy is more likely to contain useful actions
    for states encountered by the real scheduling service.

    Production hard constraints remain outside the RL environment.
    """

    environment = SchedulingEnvironment(
        slot_count=14,
        judge_count=2,
        courtroom_count=2,
    )

    scheduler = QLearningScheduler(
        exploration_rate=1.0,
        exploration_decay=0.9998,
        minimum_exploration_rate=0.05,
        random_seed=random_seed,
    )

    random_generator = random.Random(random_seed)

    actions = environment.get_actions()

    for _ in range(episodes):
        priority = round(
            random_generator.uniform(0.0, 1.0),
            1,
        )

        case_age_days = random_generator.randint(
            0,
            720,
        )

        predicted_remaining_days = random_generator.randint(
            0,
            720,
        )

        hearing_count = random_generator.randint(
            0,
            20,
        )

        judge_workload = random_generator.randrange(
            0,
            601,
            30,
        )

        courtroom_workload = random_generator.randrange(
            0,
            601,
            30,
        )

        state = build_training_state(
            priority=priority,
            case_age_days=case_age_days,
            predicted_remaining_days=(
                predicted_remaining_days
            ),
            hearing_count=hearing_count,
            judge_workload_minutes=judge_workload,
            courtroom_workload_minutes=(
                courtroom_workload
            ),
            slot_index=0,
        )

        action = scheduler.choose_action(
            state=state,
            actions=actions,
            training=True,
        )

        reward = environment.calculate_reward(
            state=state,
            action=action,
            action_judge_workload=(
                judge_workload
                + action.judge_index * 30
            ),
            action_courtroom_workload=(
                courtroom_workload
                + action.courtroom_index * 30
            ),
        )

        next_state = build_training_state(
            priority=priority,
            case_age_days=case_age_days,
            predicted_remaining_days=(
                predicted_remaining_days
            ),
            hearing_count=hearing_count,
            judge_workload_minutes=judge_workload,
            courtroom_workload_minutes=(
                courtroom_workload
            ),
            slot_index=action.slot_index,
        )

        scheduler.update(
            state=state,
            action=action,
            reward=reward,
            next_state=next_state,
            next_actions=actions,
        )

        scheduler.decay_exploration()

    return scheduler


if __name__ == "__main__":
    started_at = datetime.now()

    model = train()

    model.save(MODEL_PATH)

    elapsed = (
        datetime.now() - started_at
    ).total_seconds()

    print(
        f"Saved RL scheduling model to "
        f"{MODEL_PATH}"
    )

    print(
        f"Learned states: "
        f"{model.learned_state_count}"
    )

    print(
        f"Final exploration rate: "
        f"{model.exploration_rate:.4f}"
    )

    print(
        f"Training time: "
        f"{elapsed:.2f}s"
    )