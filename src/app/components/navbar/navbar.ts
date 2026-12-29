import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { fromEvent } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { AnimeStore } from '../../services/anime';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.html',
})
export class NavbarComponent {
  @Input() isDark = true;
  @Output() toggleTheme = new EventEmitter<void>();

  private router = inject(Router);
  store = inject(AnimeStore);

  isScrolled = signal(false);
  isMenuOpen = signal(false);

  constructor() {
    fromEvent(window, 'scroll')
      .pipe(debounceTime(15))
      .subscribe(() => {
        this.isScrolled.set(window.scrollY > 36);
      });
  }

  toggleMenu() {
    this.isMenuOpen.update((v) => !v);
  }

  navigateTo(path: string, queryParams?: Record<string, string>) {
    this.isMenuOpen.set(false);
    this.router.navigate([path], queryParams ? { queryParams } : undefined);
  }

  isRouteActive(path: string): boolean {
    if (path === '') {
      return this.router.url === '/' || this.router.url === '';
    }
    return this.router.url.startsWith('/' + path);
  }
}
