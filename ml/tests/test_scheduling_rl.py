from ml.scheduling.environment import (
    SchedulingAction,
    SchedulingEnvironment,
    SchedulingState,
)
from ml.scheduling.q_learning import QLearningScheduler


def test_environment_generates_actions():
    environment = SchedulingEnvironment(
        slot_count=2,
        judge_count=2,
        courtroom_count=2,
    )

    actions = environment.get_actions()

    assert len(actions) == 8
    assert all(isinstance(action, SchedulingAction) for action in actions)


def test_reward_prefers_earlier_slot_for_priority_case():
    state = SchedulingState(
        priority=1.0,
        case_age_days=120,
        predicted_remaining_days=60,
        hearing_count=2,
        judge_workload_minutes=30,
        courtroom_workload_minutes=30,
        slot_index=0,
    )

    early_action = SchedulingAction(
        slot_index=0,
        judge_index=0,
        courtroom_index=0,
    )

    late_action = SchedulingAction(
        slot_index=4,
        judge_index=0,
        courtroom_index=0,
    )

    early_reward = SchedulingEnvironment.calculate_reward(
        state=state,
        action=early_action,
        action_judge_workload=30,
        action_courtroom_workload=30,
    )

    late_reward = SchedulingEnvironment.calculate_reward(
        state=state,
        action=late_action,
        action_judge_workload=30,
        action_courtroom_workload=30,
    )

    assert early_reward > late_reward


def test_q_learning_updates_policy():
    environment = SchedulingEnvironment(
        slot_count=2,
        judge_count=1,
        courtroom_count=1,
    )

    scheduler = QLearningScheduler(
        exploration_rate=0.0,
    )

    state = SchedulingState(
        priority=1.0,
        case_age_days=100,
        predicted_remaining_days=50,
        hearing_count=2,
        judge_workload_minutes=0,
        courtroom_workload_minutes=0,
        slot_index=0,
    )

    actions = environment.get_actions()

    action = actions[0]

    scheduler.update(
        state=state,
        action=action,
        reward=10.0,
    )

    selected = scheduler.choose_action(
        state=state,
        actions=actions,
    )

    assert scheduler.learned_state_count == 1
    assert selected == action

from pathlib import Path

from ml.scheduling.q_learning import QLearningScheduler


def test_q_learning_model_persistence(tmp_path: Path):
    scheduler = QLearningScheduler(
        exploration_rate=0.0,
    )

    environment = SchedulingEnvironment(
        slot_count=2,
        judge_count=1,
        courtroom_count=1,
    )

    state = SchedulingState(
        priority=1.0,
        case_age_days=100,
        predicted_remaining_days=50,
        hearing_count=2,
        judge_workload_minutes=0,
        courtroom_workload_minutes=0,
        slot_index=0,
    )

    action = environment.get_actions()[0]

    scheduler.update(
        state=state,
        action=action,
        reward=10.0,
    )

    path = tmp_path / "scheduler.pkl"

    scheduler.save(path)

    loaded = QLearningScheduler.load(path)

    assert loaded.learned_state_count == 1
    assert loaded.has_learned_actions(
        state=state,
        actions=[action],
    )

def test_state_key_uses_compact_semantic_buckets():
    first_state = SchedulingState(
        priority=0.51,
        case_age_days=250,
        predicted_remaining_days=90,
        hearing_count=5,
        judge_workload_minutes=120,
        courtroom_workload_minutes=120,
        slot_index=2,
    )

    similar_state = SchedulingState(
        priority=0.69,
        case_age_days=300,
        predicted_remaining_days=150,
        hearing_count=7,
        judge_workload_minutes=150,
        courtroom_workload_minutes=150,
        slot_index=2,
    )

    assert (
        QLearningScheduler.state_key(first_state)
        == QLearningScheduler.state_key(similar_state)
    )