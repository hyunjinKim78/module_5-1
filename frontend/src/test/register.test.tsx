import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import RegisterPage from '../app/register/page';
import * as authApi from '@/lib/api/auth';

// Mock the auth API module
jest.mock('@/lib/api/auth', () => ({
  register: jest.fn(),
  ApiError: class ApiError extends Error {
    constructor(message: string, public status: number, public data?: unknown) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

describe('RegisterPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render register page title', () => {
      render(<RegisterPage />);
      expect(screen.getByRole('heading', { name: '회원가입' })).toBeInTheDocument();
    });

    it('should render email input field', () => {
      render(<RegisterPage />);
      const emailInput = screen.getByLabelText('이메일');
      expect(emailInput).toBeInTheDocument();
      expect(emailInput).toHaveAttribute('type', 'email');
      expect(emailInput).toHaveAttribute('required');
    });

    it('should render username input field', () => {
      render(<RegisterPage />);
      const usernameInput = screen.getByLabelText('사용자명');
      expect(usernameInput).toBeInTheDocument();
      expect(usernameInput).toHaveAttribute('type', 'text');
      expect(usernameInput).toHaveAttribute('required');
    });

    it('should render password input field', () => {
      render(<RegisterPage />);
      const passwordInput = screen.getByLabelText('비밀번호');
      expect(passwordInput).toBeInTheDocument();
      expect(passwordInput).toHaveAttribute('type', 'password');
      expect(passwordInput).toHaveAttribute('required');
      expect(passwordInput).toHaveAttribute('minLength', '6');
    });

    it('should render register button', () => {
      render(<RegisterPage />);
      const registerButton = screen.getByRole('button', { name: '회원가입' });
      expect(registerButton).toBeInTheDocument();
      expect(registerButton).toHaveAttribute('type', 'submit');
    });

    it('should render login link', () => {
      render(<RegisterPage />);
      const loginLink = screen.getByRole('link', { name: '로그인' });
      expect(loginLink).toBeInTheDocument();
      expect(loginLink).toHaveAttribute('href', '/login');
    });

    it('should render password hint text', () => {
      render(<RegisterPage />);
      expect(screen.getByText('비밀번호는 최소 6자 이상이어야 합니다.')).toBeInTheDocument();
    });

    it('should render "already have account" text', () => {
      render(<RegisterPage />);
      expect(screen.getByText(/이미 계정이 있으신가요\?/)).toBeInTheDocument();
    });
  });

  describe('Form Input', () => {
    it('should allow typing in email field', () => {
      render(<RegisterPage />);
      const emailInput = screen.getByLabelText('이메일') as HTMLInputElement;

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });

      expect(emailInput.value).toBe('test@example.com');
    });

    it('should allow typing in username field', () => {
      render(<RegisterPage />);
      const usernameInput = screen.getByLabelText('사용자명') as HTMLInputElement;

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });

      expect(usernameInput.value).toBe('testuser');
    });

    it('should allow typing in password field', () => {
      render(<RegisterPage />);
      const passwordInput = screen.getByLabelText('비밀번호') as HTMLInputElement;

      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      expect(passwordInput.value).toBe('password123');
    });

    it('should allow typing in all fields', () => {
      render(<RegisterPage />);
      const emailInput = screen.getByLabelText('이메일') as HTMLInputElement;
      const usernameInput = screen.getByLabelText('사용자명') as HTMLInputElement;
      const passwordInput = screen.getByLabelText('비밀번호') as HTMLInputElement;

      fireEvent.change(emailInput, { target: { value: 'user@test.com' } });
      fireEvent.change(usernameInput, { target: { value: 'myuser' } });
      fireEvent.change(passwordInput, { target: { value: 'mypassword' } });

      expect(emailInput.value).toBe('user@test.com');
      expect(usernameInput.value).toBe('myuser');
      expect(passwordInput.value).toBe('mypassword');
    });
  });

  describe('Form Validation', () => {
    it('should show error when password is less than 6 characters', async () => {
      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      const usernameInput = screen.getByLabelText('사용자명');
      const passwordInput = screen.getByLabelText('비밀번호');
      const registerButton = screen.getByRole('button', { name: '회원가입' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: '12345' } }); // Only 5 characters
      fireEvent.click(registerButton);

      await waitFor(() => {
        expect(screen.getByText('비밀번호는 최소 6자 이상이어야 합니다.')).toBeInTheDocument();
      });
    });
  });

  describe('Form Submission', () => {
    it('should call register API on form submission with valid data', async () => {
      const mockRegister = authApi.register as jest.MockedFunction<typeof authApi.register>;
      mockRegister.mockResolvedValueOnce({
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        created_at: '2024-01-01T00:00:00Z',
      });

      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      const usernameInput = screen.getByLabelText('사용자명');
      const passwordInput = screen.getByLabelText('비밀번호');
      const registerButton = screen.getByRole('button', { name: '회원가입' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(registerButton);

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith({
          email: 'test@example.com',
          username: 'testuser',
          password: 'password123',
        });
      });
    });

    it('should display loading state during submission', async () => {
      const mockRegister = authApi.register as jest.MockedFunction<typeof authApi.register>;
      mockRegister.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      const usernameInput = screen.getByLabelText('사용자명');
      const passwordInput = screen.getByLabelText('비밀번호');
      const registerButton = screen.getByRole('button', { name: '회원가입' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(registerButton);

      await waitFor(() => {
        expect(screen.getByText('처리 중...')).toBeInTheDocument();
      });
    });

    it('should display error message on API error', async () => {
      const mockRegister = authApi.register as jest.MockedFunction<typeof authApi.register>;
      mockRegister.mockRejectedValueOnce(new authApi.ApiError('이미 등록된 이메일입니다.', 400));

      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      const usernameInput = screen.getByLabelText('사용자명');
      const passwordInput = screen.getByLabelText('비밀번호');
      const registerButton = screen.getByRole('button', { name: '회원가입' });

      fireEvent.change(emailInput, { target: { value: 'existing@example.com' } });
      fireEvent.change(usernameInput, { target: { value: 'existinguser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(registerButton);

      await waitFor(() => {
        expect(screen.getByText('이미 등록된 이메일입니다.')).toBeInTheDocument();
      });
    });

    it('should display generic error message on unknown error', async () => {
      const mockRegister = authApi.register as jest.MockedFunction<typeof authApi.register>;
      mockRegister.mockRejectedValueOnce(new Error('Network error'));

      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      const usernameInput = screen.getByLabelText('사용자명');
      const passwordInput = screen.getByLabelText('비밀번호');
      const registerButton = screen.getByRole('button', { name: '회원가입' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(registerButton);

      await waitFor(() => {
        expect(screen.getByText('회원가입 중 오류가 발생했습니다.')).toBeInTheDocument();
      });
    });
  });

  describe('Input Field Placeholders', () => {
    it('should have correct placeholder for email input', () => {
      render(<RegisterPage />);
      const emailInput = screen.getByPlaceholderText('example@email.com');
      expect(emailInput).toBeInTheDocument();
    });

    it('should have correct placeholder for username input', () => {
      render(<RegisterPage />);
      const usernameInput = screen.getByPlaceholderText('사용자명을 입력하세요');
      expect(usernameInput).toBeInTheDocument();
    });

    it('should have correct placeholder for password input', () => {
      render(<RegisterPage />);
      const passwordInput = screen.getByPlaceholderText('최소 6자 이상');
      expect(passwordInput).toBeInTheDocument();
    });
  });

  describe('Disabled State During Loading', () => {
    it('should disable all inputs during loading', async () => {
      const mockRegister = authApi.register as jest.MockedFunction<typeof authApi.register>;
      mockRegister.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      const usernameInput = screen.getByLabelText('사용자명');
      const passwordInput = screen.getByLabelText('비밀번호');
      const registerButton = screen.getByRole('button', { name: '회원가입' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(registerButton);

      await waitFor(() => {
        expect(emailInput).toBeDisabled();
        expect(usernameInput).toBeDisabled();
        expect(passwordInput).toBeDisabled();
        expect(screen.getByRole('button')).toBeDisabled();
      });
    });
  });
});
