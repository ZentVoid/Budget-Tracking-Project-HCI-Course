import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login implements OnInit {
  loginForm!: FormGroup;
  hidePassword = true;
  // Async pipe in the template re-renders when this emits
  errorMessage$ = new BehaviorSubject<string>('');

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.errorMessage$.next('');
    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe((res) => {
      if (res.success) {
        this.snackBar.open('Welcome back to BudgetWise!!', 'Close', { duration: 2500 });
        this.router.navigate(['/dashboard']);
      } else {
        this.errorMessage$.next(res.message || 'Login failed.');
      }
    });
  }
}
