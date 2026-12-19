from sqlalchemy import CheckConstraint

from app.extensions import db
from app.models.user import utcnow
from app.utils.validators import decimal_to_float


class Income(db.Model):
    __tablename__ = "incomes"
    __table_args__ = (
        CheckConstraint("amount > 0", name="ck_incomes_amount_positive"),
        db.Index("ix_incomes_user_date", "user_id", "date"),
        db.Index("ix_incomes_user_source", "user_id", "source"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    source = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(255), nullable=False, default="")
    date = db.Column(db.Date, nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = db.relationship("User", back_populates="incomes")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "amount": decimal_to_float(self.amount),
            "source": self.source,
            "description": self.description,
            "date": self.date.isoformat(),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
