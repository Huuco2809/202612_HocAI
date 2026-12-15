"""ma bam file

Revision ID: d4e5f6a7b8c9
Revises: c3d4e5f6a7b8
Create Date: 2026-12-15 16:00:00.000000

"""
import hashlib
import os
from pathlib import Path
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd4e5f6a7b8c9'
down_revision: Union[str, Sequence[str], None] = 'c3d4e5f6a7b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('file_tai_len', sa.Column('ma_bam', sa.String(length=64), nullable=True))
    op.create_index(op.f('ix_file_tai_len_ma_bam'), 'file_tai_len', ['ma_bam'], unique=False)
    # Tính mã cho các file đã đẩy trước đây (nếu còn file trên đĩa) để lần đẩy lại cũng được nhận ra
    goc = Path(os.getenv("THU_MUC_FILE") or "data/pdfs")
    bang = sa.table('file_tai_len', sa.column('id', sa.Integer), sa.column('dot', sa.String), sa.column('duong_dan', sa.String), sa.column('ma_bam', sa.String))
    conn = op.get_bind()
    for id_, dot, dd in conn.execute(sa.select(bang.c.id, bang.c.dot, bang.c.duong_dan)).fetchall():
        for p in (Path(dd), goc / dot / dd.replace("\\", "/").rsplit("/", 1)[-1]):
            if p.is_file():
                h = hashlib.sha256()
                with p.open("rb") as f:
                    for khuc in iter(lambda: f.read(1 << 20), b""):
                        h.update(khuc)
                conn.execute(bang.update().where(bang.c.id == id_).values(ma_bam=h.hexdigest()))
                break


def downgrade() -> None:
    op.drop_index(op.f('ix_file_tai_len_ma_bam'), table_name='file_tai_len')
    op.drop_column('file_tai_len', 'ma_bam')
