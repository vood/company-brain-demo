#!/usr/bin/env python3
"""Build the canonical Data Analytics MCP artifact used by this demo."""

from __future__ import annotations

import csv
import json
import sqlite3
from pathlib import Path


ROOT = Path(__file__).resolve().parent
CSV_PATH = ROOT / "data" / "demo-product-growth.csv"
OUTPUT_PATH = ROOT / "artifact.json"
GENERATED_AT = "2026-07-13T10:45:00Z"


SOURCE_SQL = """SELECT
  week_start,
  acquisition_channel,
  signups,
  activated_users,
  paid_conversions,
  revenue_usd,
  support_tickets,
  1.0 * activated_users / NULLIF(signups, 0) AS activation_rate,
  1.0 * paid_conversions / NULLIF(activated_users, 0) AS paid_conversion_rate,
  100.0 * support_tickets / NULLIF(signups, 0) AS tickets_per_100_signups
FROM growth
ORDER BY week_start, acquisition_channel"""


def rows_as_dicts(cursor: sqlite3.Cursor) -> list[dict]:
    columns = [column[0] for column in cursor.description]
    return [dict(zip(columns, row)) for row in cursor.fetchall()]


def load_data() -> sqlite3.Connection:
    connection = sqlite3.connect(":memory:")
    connection.execute(
        """CREATE TABLE growth (
          week_start TEXT,
          acquisition_channel TEXT,
          signups INTEGER,
          activated_users INTEGER,
          paid_conversions INTEGER,
          revenue_usd INTEGER,
          support_tickets INTEGER
        )"""
    )
    with CSV_PATH.open(newline="") as source:
        rows = list(csv.DictReader(source))
    connection.executemany(
        "INSERT INTO growth VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
            (
                row["week_start"],
                row["acquisition_channel"],
                int(row["signups"]),
                int(row["activated_users"]),
                int(row["paid_conversions"]),
                int(row["revenue_usd"]),
                int(row["support_tickets"]),
            )
            for row in rows
        ],
    )
    assert len(rows) == 32
    return connection


def build_datasets(connection: sqlite3.Connection) -> dict[str, list[dict]]:
    weekly = rows_as_dicts(
        connection.execute(
            """SELECT
              week_start AS week,
              SUM(signups) AS signups,
              SUM(activated_users) AS activated_users,
              SUM(paid_conversions) AS paid_conversions,
              SUM(revenue_usd) AS revenue_usd,
              SUM(support_tickets) AS support_tickets,
              1.0 * SUM(activated_users) / SUM(signups) AS activation_rate,
              1.0 * SUM(paid_conversions) / SUM(activated_users) AS paid_conversion_rate,
              100.0 * SUM(support_tickets) / SUM(signups) AS tickets_per_100_signups
            FROM growth
            GROUP BY week_start
            ORDER BY week_start"""
        )
    )
    channel_weekly = rows_as_dicts(connection.execute(SOURCE_SQL))
    for row in channel_weekly:
        row["week"] = row.pop("week_start")

    channel_growth = rows_as_dicts(
        connection.execute(
            """WITH totals AS (
              SELECT acquisition_channel,
                SUM(signups) AS signups_total,
                SUM(activated_users) AS activated_total,
                SUM(paid_conversions) AS paid_total,
                SUM(revenue_usd) AS revenue_total,
                SUM(support_tickets) AS tickets_total,
                1.0 * SUM(activated_users) / SUM(signups) AS activation_rate,
                1.0 * SUM(paid_conversions) / SUM(activated_users) AS paid_conversion_rate,
                100.0 * SUM(support_tickets) / SUM(signups) AS tickets_per_100_signups
              FROM growth GROUP BY acquisition_channel
            ), first_last AS (
              SELECT acquisition_channel,
                MAX(CASE WHEN week_start='2026-04-06' THEN signups END) AS first_signups,
                MAX(CASE WHEN week_start='2026-05-25' THEN signups END) AS last_signups,
                MAX(CASE WHEN week_start='2026-04-06' THEN revenue_usd END) AS first_revenue,
                MAX(CASE WHEN week_start='2026-05-25' THEN revenue_usd END) AS last_revenue,
                MAX(CASE WHEN week_start='2026-04-06' THEN 1.0*paid_conversions/activated_users END) AS first_paid_rate,
                MAX(CASE WHEN week_start='2026-05-25' THEN 1.0*paid_conversions/activated_users END) AS last_paid_rate,
                MAX(CASE WHEN week_start='2026-04-06' THEN 100.0*support_tickets/signups END) AS first_ticket_rate,
                MAX(CASE WHEN week_start='2026-05-25' THEN 100.0*support_tickets/signups END) AS last_ticket_rate
              FROM growth GROUP BY acquisition_channel
            )
            SELECT totals.*,
              1.0 * (last_signups-first_signups) / first_signups AS signup_growth,
              1.0 * (last_revenue-first_revenue) / first_revenue AS revenue_growth,
              last_paid_rate-first_paid_rate AS paid_rate_change,
              last_ticket_rate-first_ticket_rate AS ticket_rate_change_per_100
            FROM totals JOIN first_last USING (acquisition_channel)
            ORDER BY revenue_growth DESC"""
        )
    )
    first, last = weekly[0], weekly[-1]
    summary = [
        {
            "current_week": last["week"],
            "signups": last["signups"],
            "signup_growth": (last["signups"] - first["signups"]) / first["signups"],
            "revenue_usd": last["revenue_usd"],
            "revenue_growth": (last["revenue_usd"] - first["revenue_usd"]) / first["revenue_usd"],
            "tickets_per_100_signups": last["tickets_per_100_signups"],
            "ticket_rate_change_per_100": last["tickets_per_100_signups"] - first["tickets_per_100_signups"],
        }
    ]
    return {
        "summary": summary,
        "weekly": weekly,
        "channel_growth": channel_growth,
        "channel_weekly": channel_weekly,
    }


def build_source() -> dict:
    return {
        "id": "synthetic_growth_sql",
        "label": "Synthetic product-growth sample",
        "path": "data/demo-product-growth.csv",
        "query": {
            "engine": "sqlite",
            "language": "sql",
            "id": "demo-growth-analysis-v1",
            "executed_at": GENERATED_AT,
            "description": "Loads the synthetic weekly acquisition data and computes funnel and support rates.",
            "sql": SOURCE_SQL + ";",
            "tables_used": ["growth"],
            "filters": [
                "Eight complete weeks from 2026-04-06 through 2026-05-25",
                "All four acquisition channels",
                "Synthetic sample; no real customers",
            ],
            "metric_definitions": [
                "Activation rate = activated users / signups.",
                "Paid conversion rate = paid conversions / activated users.",
                "Support burden = support tickets / signups × 100.",
                "Growth = (May 25 value - April 6 value) / April 6 value.",
            ],
        },
    }


def build_artifact(datasets: dict[str, list[dict]]) -> dict:
    source = build_source()
    manifest = {
        "version": 1,
        "surface": "report",
        "title": "Synthetic Growth Channel Review",
        "description": "Interactive Data Analytics MCP report demo using synthetic product-growth data.",
        "generatedAt": GENERATED_AT,
        "cards": [
            {
                "id": "weekly_signups",
                "dataset": "summary",
                "sourceId": source["id"],
                "description": "Total signups in the latest complete week.",
                "metrics": [
                    {"label": "Weekly signups", "field": "signups", "format": "number"},
                    {"label": "vs. Apr 6", "field": "signup_growth", "format": "percent", "signed": True},
                ],
            },
            {
                "id": "weekly_revenue",
                "dataset": "summary",
                "sourceId": source["id"],
                "description": "Revenue in the latest complete week.",
                "metrics": [
                    {"label": "Weekly revenue", "field": "revenue_usd", "format": "currency"},
                    {"label": "vs. Apr 6", "field": "revenue_growth", "format": "percent", "signed": True},
                ],
            },
            {
                "id": "support_burden",
                "dataset": "summary",
                "sourceId": source["id"],
                "description": "Support tickets generated per 100 signups in the latest week.",
                "metrics": [
                    {"label": "Tickets / 100 signups", "field": "tickets_per_100_signups", "format": "number"},
                    {"label": "change vs. Apr 6", "field": "ticket_rate_change_per_100", "format": "number", "signed": True},
                ],
            },
        ],
        "charts": [
            {
                "id": "channel_revenue_growth",
                "title": "First-to-last-week revenue growth by channel",
                "subtitle": "Partners and Referral grew fastest; Paid Search moved in the opposite direction.",
                "type": "bar",
                "dataset": "channel_growth",
                "sourceId": source["id"],
                "encodings": {
                    "x": {"field": "acquisition_channel", "type": "nominal", "label": "Acquisition channel"},
                    "y": {"field": "revenue_growth", "type": "quantitative", "label": "Revenue growth", "format": "percent"},
                },
                "valueFormat": "percent",
                "layout": "full",
            },
            {
                "id": "paid_conversion_trend",
                "title": "Activated-to-paid conversion rate by channel",
                "subtitle": "Paid Search fell while the other channels held or improved.",
                "type": "line",
                "dataset": "channel_weekly",
                "sourceId": source["id"],
                "encodings": {
                    "x": {"field": "week", "type": "temporal", "label": "Week"},
                    "y": {"field": "paid_conversion_rate", "type": "quantitative", "label": "Paid conversion rate", "format": "percent"},
                    "color": {"field": "acquisition_channel", "type": "nominal", "label": "Channel"},
                },
                "valueFormat": "percent",
                "layout": "full",
            },
        ],
        "tables": [
            {
                "id": "channel_evidence",
                "title": "Acquisition channel evidence",
                "subtitle": "Eight complete weeks; growth compares May 25 with April 6.",
                "dataset": "channel_growth",
                "sourceId": source["id"],
                "defaultSort": {"field": "revenue_growth", "direction": "desc"},
                "density": "spacious",
                "layout": "full",
                "columns": [
                    {"field": "acquisition_channel", "label": "Channel", "type": "text"},
                    {"field": "signups_total", "label": "Signups", "format": "number"},
                    {"field": "revenue_total", "label": "Revenue", "format": "currency"},
                    {"field": "activation_rate", "label": "Activation", "format": "percent"},
                    {"field": "paid_conversion_rate", "label": "Activated → paid", "format": "percent"},
                    {"field": "revenue_growth", "label": "Revenue growth", "format": "percent", "movement": True},
                    {"field": "tickets_per_100_signups", "label": "Tickets / 100 signups", "format": "number"},
                ],
            }
        ],
        "sources": [source],
        "blocks": [
            {"id": "title", "type": "markdown", "body": "# Synthetic Growth Channel Review"},
            {
                "id": "executive_summary",
                "type": "markdown",
                "sourceId": source["id"],
                "body": "## Executive Summary\n\n- **Overall growth is real but less efficient.** Weekly signups increased **38.0%** and revenue increased **31.8%**, while support burden rose from **7.4 to 9.2 tickets per 100 signups**.\n- **Partners and Referral are the healthiest incremental bets.** Their weekly revenue increased **77.1%** and **56.3%**, respectively, with support burden improving.\n- **Paid Search is the exception hidden by the aggregate.** Its signups rose **47.2%**, but revenue fell **18.3%**, activated-to-paid conversion declined **5.9 percentage points**, and support burden increased by **6.4 tickets per 100 signups**.\n- **Recommendation:** shift marginal acquisition effort toward Partners and Referral while diagnosing or temporarily capping Paid Search.",
            },
            {"id": "headline_metrics", "type": "metric-strip", "cardIds": ["weekly_signups", "weekly_revenue", "support_burden"]},
            {
                "id": "growth_section",
                "type": "markdown",
                "sourceId": source["id"],
                "body": "## Partners and Referral turn growth into revenue\n\nPartners grew weekly signups **70.8%** and revenue **77.1%**; Referral grew signups **36.1%** and revenue **56.3%**. Both reduced support tickets per 100 signups, making them the clearest candidates for incremental investment.",
            },
            {"id": "growth_chart", "type": "chart", "chartId": "channel_revenue_growth", "layout": "full"},
            {
                "id": "paid_search_section",
                "type": "markdown",
                "sourceId": source["id"],
                "body": "## Paid Search adds volume but destroys downstream quality\n\nPaid Search signups climbed from **360 to 530**, yet weekly revenue fell from **$12.0k to $9.8k**. Activated-to-paid conversion dropped from **29.3% to 23.3%**, while support burden more than doubled from **8.3 to 14.7 tickets per 100 signups**.",
            },
            {"id": "conversion_chart", "type": "chart", "chartId": "paid_conversion_trend", "layout": "full"},
            {"id": "evidence_section", "type": "markdown", "body": "## Channel-level evidence\n\nUse the sortable table to compare scale, funnel quality, revenue movement, and support burden."},
            {"id": "evidence_table", "type": "table", "tableId": "channel_evidence", "layout": "full"},
            {
                "id": "next_steps",
                "type": "markdown",
                "sourceId": source["id"],
                "body": "## Recommended next steps\n\n1. **Reallocate the next marginal acquisition dollar** toward Partners and Referral while maintaining Organic as the scale anchor.\n2. **Put Paid Search behind a quality gate** based on activated-to-paid conversion and tickets per 100 signups.\n3. **Trace the May deterioration** through campaign, landing page, and signup cohort.",
            },
            {
                "id": "further_questions",
                "type": "markdown",
                "body": "## Further questions\n\n- Which Paid Search campaigns account for the conversion decline?\n- Did landing-page, targeting, pricing, or onboarding changes occur around May 4?\n- Does the recommendation hold after including acquisition cost and contribution margin?",
            },
            {
                "id": "caveats",
                "type": "markdown",
                "sourceId": source["id"],
                "body": "## Caveats and assumptions\n\nThis is a **synthetic demonstration**, not a real company recommendation. It covers eight complete weeks and contains no acquisition-cost, margin, retention, cohort-age, or campaign-level data. The findings are descriptive, not causal.",
            },
        ],
    }
    return {
        "surface": "report",
        "manifest": manifest,
        "snapshot": {
            "version": 1,
            "generatedAt": GENERATED_AT,
            "status": "fixture",
            "datasets": datasets,
        },
        "sources": [source],
        "package_info": {"demo": True, "label": "Synthetic product-growth demo"},
    }


def main() -> None:
    connection = load_data()
    artifact = build_artifact(build_datasets(connection))
    OUTPUT_PATH.write_text(json.dumps(artifact, indent=2) + "\n")
    print(f"Wrote {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
