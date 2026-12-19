import { render, screen } from '@testing-library/react';
import { Wallet } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import StatCard from '../components/ui/StatCard';

describe('StatCard', () => {
  it('renders title, value, and subtitle', () => {
    render(
      <StatCard
        title="Current Balance"
        value="₹32,500.00"
        subtitle="All-time income minus expenses"
        icon={Wallet}
      />
    );

    expect(screen.getByText('Current Balance')).toBeInTheDocument();
    expect(screen.getByText('₹32,500.00')).toBeInTheDocument();
    expect(screen.getByText('All-time income minus expenses')).toBeInTheDocument();
  });
});
