import { test } from '@playwright/test';

const mockUser = {
  id: 1,
  email: 'test@example.com',
  name: 'Test User',
  full_name: 'Test User',
  is_admin: false,
  target_role: 'Software Engineer',
};

test.describe('Practice Page Debug - Check Console', () => {

  test('should load Practice Page and capture console errors', async ({ page }) => {
    const consoleMessages = [];
    const errors = [];

    page.on('console', msg => {
      consoleMessages.push({ type: msg.type(), text: msg.text() });
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    page.on('pageerror', err => {
      errors.push(err.message);
    });

    await page.addInitScript(({ user, token }) => {
      localStorage.setItem('iai_token', token);
      localStorage.setItem('user', JSON.stringify(user));
    }, { user: mockUser, token: 'mock_jwt_token' });

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockUser),
      });
    });

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    console.log('Console messages:', JSON.stringify(consoleMessages, null, 2));
    console.log('Errors:', JSON.stringify(errors, null, 2));

    // Check current URL
    console.log('Current URL:', page.url());

    // Check if root has content
    const rootContent = await page.locator('#root').innerHTML();
    console.log('Root content length:', rootContent.length);

    // If there's an error, the page will show the error boundary
    if (errors.length > 0) {
      console.log('Found errors in page');
    }
  });

});
