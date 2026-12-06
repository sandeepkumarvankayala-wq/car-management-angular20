import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TeamRole } from '../../services/car.service';
import { DemoSessionService } from '../../services/demo-session.service';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  readonly session = inject(DemoSessionService);
  private readonly router = inject(Router);
  error = signal('');
  submitting = signal(false);
  form = { name: '', email: '', role: 'Car.Initiator' as TeamRole, password: '', confirmPassword: '' };

  get matchingAccount() {
    const email = this.form.email.trim().toLocaleLowerCase();
    return email ? this.session.accounts().find(account => account.email.toLocaleLowerCase() === email) : undefined;
  }

  async register() {
    this.error.set('');
    if (this.form.password.length < 8) {
      this.error.set('Password must be at least 8 characters long.');
      return;
    }

    if (this.form.password !== this.form.confirmPassword) {
      this.error.set('Passwords do not match.');
      return;
    }

    this.submitting.set(true);
    try {
      const result = await this.session.register(this.form);
      if (result === 'already-registered') {
        this.error.set('An account with this email already has a password. Sign in instead.');
        return;
      }
      if (result === 'account-name-mismatch') {
        this.error.set('This email is already assigned to a team member. Enter the invited name exactly to activate it.');
        return;
      }
      if (result === 'invalid-password') {
        this.error.set('Password must be at least 8 characters long.');
        return;
      }

      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(error instanceof Error ? `Registration failed: ${error.message}` : 'Registration failed. Please try again.');
    } finally {
      this.submitting.set(false);
    }
  }
}
