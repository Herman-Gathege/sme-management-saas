from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app.models.sale import Sale
from app.utils.decorators import owner_required

kra_bp = Blueprint(
    "kra",
    __name__,
    url_prefix="/api/kra"
)


@kra_bp.route("/debug", methods=["GET"])
@jwt_required()
@owner_required
def kra_debug():

    sales = (
        Sale.query
        .order_by(Sale.id.desc())
        .limit(50)
        .all()
    )

    results = []

    for sale in sales:
        results.append({
            "sale_id": sale.id,
            "total_amount": float(sale.total_amount),
            "kra_status": sale.kra_status,
            "kra_icn": sale.kra_icn,
            "kra_control_number": sale.kra_control_number,
            "kra_response_payload": sale.kra_response_payload,
            "created_at": sale.created_at.isoformat()
        })

    return jsonify(results)