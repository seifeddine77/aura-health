"""Add user auth columns and daily_checkins table

Revision ID: 002_auth_and_checkins
Revises: 001_initial_schema
Create Date: 2026-11-29 14:50:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '002_auth_and_checkins'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('full_name', sa.String(length=120), nullable=True))
    op.add_column('users', sa.Column('password_hash', sa.String(length=255), nullable=True))

    op.create_table(
        'daily_checkins',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('checkin_date', sa.Date(), nullable=False),
        sa.Column('energy_score', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('sleep_score', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('digestion_score', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('stress_score', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('symptoms', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('tcm_insight', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_daily_checkins_user_id', 'daily_checkins', ['user_id'])
    op.create_index('ix_daily_checkins_checkin_date', 'daily_checkins', ['checkin_date'])


def downgrade() -> None:
    op.drop_index('ix_daily_checkins_checkin_date', table_name='daily_checkins')
    op.drop_index('ix_daily_checkins_user_id', table_name='daily_checkins')
    op.drop_table('daily_checkins')
    op.drop_column('users', 'password_hash')
    op.drop_column('users', 'full_name')
