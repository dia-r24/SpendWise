import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import BudgetsPage from '../pages/BudgetsPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, name: 'Asha', email: 'asha@example.com', currency: 'INR' },
    currency: 'INR',
  }),
}));

vi.mock('../api/budgets', () => ({
  getBudgetsApi: vi.fn().mockResolvedValue({
    month: 12,
    year: 2026,
    overall: {
      id: 1,
      category: null,
      amount: 20000,
      spent: 17000,
      remaining: 3000,
      percentage: 85,
      progress_bar_percentage: 85,
      status: 'warning',
      warning_message: 'Approaching limit! You have used 85.0% of your overall monthly budget.',
    },
    categories: [
      {
        id: 2,
        category: 'Food',
        amount: 5000,
        spent: 6000,
        remaining: -1000,
        percentage: 120,
        progress_bar_percentage: 100,
        status: 'exceeded',
        warning_message: 'Budget exceeded! You have spent 120.0% of your Food budget.',
      },
    ],
    warnings: [
      {
        budget_id: 1,
        category: 'Overall Monthly',
        status: 'warning',
        percentage: 85,
        message: 'Approaching limit! You have used 85.0% of your overall monthly budget.',
      },
      {
        budget_id: 2,
        category: 'Food',
        status: 'exceeded',
        percentage: 120,
        message: 'Budget exceeded! You have spent 120.0% of your Food budget.',
      },
    ],
    summary: {
      effective_budget: 20000,
      budget_source: 'overall',
      total_spent: 17000,
      remaining: 3000,
      category_budgets_total: 5000,
      unallocated_from_overall: 15000,
      over_allocated: false,
    },
  }),
  createBudgetApi: vi.fn(),
  updateBudgetApi: vi.fn(),
  deleteBudgetApi: vi.fn(),
}));

describe('BudgetsPage', () => {
  it('renders overall budget, category budget, and 80%/100% warning alerts', async () => {
    render(
      <ToastProvider>
        <BudgetsPage />
      </ToastProvider>
    );

    expect(await screen.findByText('Overall Monthly Budget')).toBeInTheDocument();
    expect(screen.getByText('Food')).toBeInTheDocument();
    expect(screen.getByText('Warning (80%+)')).toBeInTheDocument();
    expect(screen.getByText('Exceeded (100%+)')).toBeInTheDocument();
    expect(screen.getByText(/Approaching limit!/i)).toBeInTheDocument();
    expect(screen.getByText(/Budget exceeded!/i)).toBeInTheDocument();
  });
});
