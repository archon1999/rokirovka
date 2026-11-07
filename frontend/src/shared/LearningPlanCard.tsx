import { Link } from "react-router";
import { Paper } from "@mui/material";
import { Icon } from "./Icon";
import { Disclosure } from "./Disclosure";
import { uzbekDate } from "./date";
import type { LearningPlan } from "./types";

export function LearningPlanCard({ plan }: { plan?: LearningPlan }) {
  if (!plan) return null;
  return (
    <Paper component="section" className="learning-plan">
      <div className="learning-plan-heading">
        <div>
          <span className="overline">BUGUNGI REJA</span>
          <h2>O‘qing, mashq qiling, partiyada sinang</h2>
        </div>
        <span>{uzbekDate(plan.date, false)}</span>
      </div>
      <ol>
        {plan.steps.map((step, i) => (
          <li key={i} className={step.done ? "done" : ""}>
            <Link to={step.url}>
              <span className="learning-step-number">
                {step.done ? <Icon name="Check" size={17} /> : i + 1}
              </span>
              <div>
                <small>
                  {step.kind}
                  {step.done ? " · Bajarilgan" : ""}
                </small>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
              <Icon name="ArrowRight" size={17} />
            </Link>
          </li>
        ))}
      </ol>
      {plan.topics.length > 0 && (
        <Disclosure className="learning-evidence" title="Mavzular bo‘yicha natijalar">
          <p>{plan.basis}</p>
          <div className="learning-evidence-topics">
            {plan.topics.map((topic) => (
              <Link key={topic.key} to={`/puzzles?theme=${topic.key}&count=5`}>
                <strong>{topic.title}</strong>
                <span>
                  {topic.solved} / {topic.attempts} to‘g‘ri · {topic.accuracy}%
                </span>
                {!topic.enough && (
                  <small>Yana mashq qilib ko‘ring · xulosa qilish uchun urinishlar hali kam</small>
                )}
              </Link>
            ))}
          </div>
        </Disclosure>
      )}
    </Paper>
  );
}
