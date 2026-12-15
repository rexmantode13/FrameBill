import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import DashboardPage from '../pages/DashboardPage';
import LandingPage from '../pages/LandingPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({
      data: { total_invoices: 0, status_counts: {}, totals_by_currency: {}, recent_invoices: [], top_services: [] },
    }),
  },
}));

describe('P5 pages', () => {
  it('renders LandingPage headline', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Create invoices that look as good as/i)).toBeInTheDocument();
  });

  it('renders DashboardPage', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
  });
});
