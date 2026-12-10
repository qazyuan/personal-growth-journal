export type ExpressionFeedback = { observation: string; question: string };

export type ExpressionPractice = {
  id: string;
  first_draft: string;
  feedback: ExpressionFeedback | null;
  revision: string | null;
  created_at: string;
};

export function readExpressionFeedback(value: unknown): ExpressionFeedback | null {
  if (!value || typeof value !== "object") return null;
  const { observation, question } = value as Partial<ExpressionFeedback>;
  if (typeof observation !== "string" || typeof question !== "string") return null;
  if (!observation.trim() || !question.trim() || observation.length > 180 || question.length > 180) return null;
  return { observation: observation.trim(), question: question.trim() };
}
