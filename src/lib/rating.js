/**
 * Average and distribution of 1–5 star ratings. The average is rounded to one
 * decimal, as the storefront shows it.
 */
export function summarize(ratings) {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  for (const r of ratings) {
    if (Number.isInteger(r) && r >= 1 && r <= 5) {
      distribution[r] += 1;
      total += r;
    }
  }
  const count = Object.values(distribution).reduce((a, b) => a + b, 0);
  return {
    count,
    average: count === 0 ? null : Math.round((total / count) * 10) / 10,
    distribution,
  };
}

/** Validate a submitted review; returns a list of problems, empty when fine. */
export function validateReview({ customerRef, rating, title, body }) {
  const problems = [];
  if (typeof customerRef !== 'string' || !/^C-\d{6}$/.test(customerRef)) problems.push('customerRef');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) problems.push('rating');
  if (title !== undefined && (typeof title !== 'string' || title.length > 120)) problems.push('title');
  if (body !== undefined && (typeof body !== 'string' || body.length > 4000)) problems.push('body');
  return problems;
}
