"""Let admins hide spam or duplicate reports without deleting them.

A hidden report keeps its row; who hid it, when and why are recorded so the
decision can be reviewed or undone.
"""

import sqlalchemy as sa
from alembic import op

revision = "0008_report_moderation"
down_revision = "0007_repair_tracking"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("report", sa.Column("hidden_at", sa.DateTime(timezone=True)))
    op.add_column("report", sa.Column("hidden_reason", sa.Text()))
    op.add_column("report", sa.Column("hidden_by", sa.Uuid()))
    op.create_check_constraint(
        "ck_report_hidden_reason",
        "report",
        "(hidden_at IS NULL) = (hidden_reason IS NULL)",
    )


def downgrade() -> None:
    op.drop_constraint("ck_report_hidden_reason", "report", type_="check")
    op.drop_column("report", "hidden_by")
    op.drop_column("report", "hidden_reason")
    op.drop_column("report", "hidden_at")
