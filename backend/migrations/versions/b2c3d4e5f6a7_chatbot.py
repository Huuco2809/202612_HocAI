"""chatbot

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-12-15 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('tin_nhan_chat',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('nguoi_dung_id', sa.Integer(), nullable=False),
    sa.Column('vai', sa.String(length=10), nullable=False),
    sa.Column('noi_dung', sa.Text(), nullable=False),
    sa.Column('luc', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['nguoi_dung_id'], ['nguoi_dung.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_tin_nhan_chat_nguoi_dung_id'), 'tin_nhan_chat', ['nguoi_dung_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_tin_nhan_chat_nguoi_dung_id'), table_name='tin_nhan_chat')
    op.drop_table('tin_nhan_chat')
