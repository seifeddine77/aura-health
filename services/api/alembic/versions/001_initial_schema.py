"""Initial schema migration

Revision ID: 001_initial_schema
Revises:
Create Date: 2026-11-24 12:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '001_initial_schema'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('email', sa.String(length=255), nullable=False, unique=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('locale', sa.String(length=10), nullable=False, server_default='en'),
        sa.Column('premium_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)

    # 2. consents table
    op.create_table(
        'consents',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('type', sa.String(length=50), nullable=False),
        sa.Column('version', sa.String(length=20), nullable=False, server_default='1.0'),
        sa.Column('accepted_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_consents_user_id', 'consents', ['user_id'])

    # 3. health_profiles table
    op.create_table(
        'health_profiles',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('first_name', sa.String(length=100), nullable=True),
        sa.Column('birth_date', sa.Date(), nullable=False),
        sa.Column('sex', sa.String(length=20), nullable=False),
        sa.Column('height_cm', sa.Numeric(5, 2), nullable=True),
        sa.Column('weight_kg', sa.Numeric(5, 2), nullable=True),
        sa.Column('pregnant', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('conditions', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('allergies', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('medications', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('lifestyle', sa.JSON(), nullable=False, server_default='{}'),
        sa.Column('goals', sa.JSON(), nullable=False, server_default='[]'),
    )

    # 4. conversations table
    op.create_table(
        'conversations',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False, server_default='New Health Discussion'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_conversations_user_id', 'conversations', ['user_id'])

    # 5. messages table
    op.create_table(
        'messages',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('conversation_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('conversations.id', ondelete='CASCADE'), nullable=False),
        sa.Column('role', sa.String(length=20), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('attachments', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('safety_flags', sa.JSON(), nullable=False, server_default='{}'),
        sa.Column('tokens_in', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('tokens_out', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_messages_conversation_id', 'messages', ['conversation_id'])

    # 6. lab_reports table
    op.create_table(
        'lab_reports',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('file_path', sa.String(length=500), nullable=False),
        sa.Column('report_date', sa.Date(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='pending'),
        sa.Column('raw_extraction', sa.JSON(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_lab_reports_user_id', 'lab_reports', ['user_id'])

    # 7. lab_results table
    op.create_table(
        'lab_results',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('report_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('lab_reports.id', ondelete='CASCADE'), nullable=False),
        sa.Column('marker_code', sa.String(length=50), nullable=False),
        sa.Column('marker_name', sa.String(length=200), nullable=False),
        sa.Column('value', sa.Numeric(10, 3), nullable=True),
        sa.Column('unit', sa.String(length=50), nullable=False, server_default=''),
        sa.Column('ref_low', sa.Numeric(10, 3), nullable=True),
        sa.Column('ref_high', sa.Numeric(10, 3), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='normal'),
        sa.Column('user_corrected', sa.Boolean(), nullable=False, server_default='false'),
    )
    op.create_index('ix_lab_results_report_id', 'lab_results', ['report_id'])
    op.create_index('ix_lab_results_marker_code', 'lab_results', ['marker_code'])

    # 8. usage_counters table
    op.create_table(
        'usage_counters',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('day', sa.Date(), nullable=False),
        sa.Column('messages_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reports_count', sa.Integer(), nullable=False, server_default='0'),
        sa.PrimaryKeyConstraint('user_id', 'day', name='pk_usage_counters'),
    )
    op.create_index('ix_usage_counters_user_id', 'usage_counters', ['user_id'])

    # 9. safety_events table (anonymized)
    op.create_table(
        'safety_events',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('type', sa.String(length=100), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_safety_events_type', 'safety_events', ['type'])


def downgrade() -> None:
    op.drop_table('safety_events')
    op.drop_table('usage_counters')
    op.drop_table('lab_results')
    op.drop_table('lab_reports')
    op.drop_table('messages')
    op.drop_table('conversations')
    op.drop_table('health_profiles')
    op.drop_table('consents')
    op.drop_table('users')
