"""dang nhap

Revision ID: a1b2c3d4e5f6
Revises: 97fb5ceec512
Create Date: 2026-12-14 17:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '97fb5ceec512'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('nguoi_dung',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('ten_dang_nhap', sa.String(length=40), nullable=False),
    sa.Column('ho_ten', sa.String(length=80), nullable=False),
    sa.Column('mat_khau', sa.String(length=300), nullable=False),
    sa.Column('vai_tro', sa.String(length=20), nullable=False),
    sa.Column('khoa', sa.Boolean(), nullable=False),
    sa.Column('phai_doi_mat_khau', sa.Boolean(), nullable=False),
    sa.Column('tao_luc', sa.DateTime(), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('ten_dang_nhap')
    )
    op.create_table('phien_dang_nhap',
    sa.Column('ma_bam', sa.String(length=64), nullable=False),
    sa.Column('nguoi_dung_id', sa.Integer(), nullable=False),
    sa.Column('het_han', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['nguoi_dung_id'], ['nguoi_dung.id'], ),
    sa.PrimaryKeyConstraint('ma_bam')
    )
    op.create_index(op.f('ix_phien_dang_nhap_nguoi_dung_id'), 'phien_dang_nhap', ['nguoi_dung_id'], unique=False)
    with op.batch_alter_table('file_tai_len') as b:
        b.add_column(sa.Column('nguoi', sa.String(length=80), nullable=True))
    with op.batch_alter_table('nhat_ky') as b:
        b.add_column(sa.Column('nguoi', sa.String(length=80), nullable=True))
        b.add_column(sa.Column('nguoi_hoan_tac', sa.String(length=80), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table('nhat_ky') as b:
        b.drop_column('nguoi_hoan_tac')
        b.drop_column('nguoi')
    with op.batch_alter_table('file_tai_len') as b:
        b.drop_column('nguoi')
    op.drop_index(op.f('ix_phien_dang_nhap_nguoi_dung_id'), table_name='phien_dang_nhap')
    op.drop_table('phien_dang_nhap')
    op.drop_table('nguoi_dung')
