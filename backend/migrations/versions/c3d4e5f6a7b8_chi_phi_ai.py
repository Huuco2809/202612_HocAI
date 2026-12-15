"""chi phi ai

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
Create Date: 2026-12-15 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c3d4e5f6a7b8'
down_revision: Union[str, Sequence[str], None] = 'b2c3d4e5f6a7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('luot_goi_ai',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('luc', sa.DateTime(), nullable=False),
    sa.Column('tinh_nang', sa.String(length=20), nullable=False),
    sa.Column('model', sa.String(length=80), nullable=False),
    sa.Column('nguoi', sa.String(length=80), nullable=True),
    sa.Column('file_id', sa.Integer(), nullable=True),
    sa.Column('ten', sa.String(length=300), nullable=True),
    sa.Column('token_vao', sa.Integer(), nullable=False),
    sa.Column('token_ra', sa.Integer(), nullable=False),
    sa.Column('token_cache_doc', sa.Integer(), nullable=False),
    sa.Column('token_cache_ghi', sa.Integer(), nullable=False),
    sa.Column('usd', sa.Float(), nullable=True),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_luot_goi_ai_luc'), 'luot_goi_ai', ['luc'], unique=False)
    op.create_index(op.f('ix_luot_goi_ai_file_id'), 'luot_goi_ai', ['file_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_luot_goi_ai_file_id'), table_name='luot_goi_ai')
    op.drop_index(op.f('ix_luot_goi_ai_luc'), table_name='luot_goi_ai')
    op.drop_table('luot_goi_ai')
