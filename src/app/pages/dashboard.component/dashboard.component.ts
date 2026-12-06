import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CarService } from '../../services/car.service';
import { DemoSessionService } from '../../services/demo-session.service';
import { CarStatus, Severity } from '../../models/car.model';

const statusColors: Record<CarStatus, string> = {
  Draft: '#a0a9b8',
  Submitted: '#6b8df5',
  Assigned: '#8d78e8',
  Containment: '#e8a94b',
  'Root Cause': '#e17c58',
  'Corrective Action': '#4da6a0',
  Verification: '#5b9bd5',
  Closed: '#39a889'
};

const severityColors: Record<Severity, string> = {
  Critical: '#e56b72',
  High: '#e9a34b',
  Medium: '#648ce8',
  Low: '#43aa91'
};

@Component({
  standalone: true, imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  service = inject(CarService);
  authService = inject(DemoSessionService);
  get firstName() {
    return this.authService.currentUser()?.name.split(/\s+/)[0] ?? 'there';
  }
  get dateLabel() {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date()).toUpperCase();
  }
  get greeting() {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  }
  get statusStats() {
    return this.service.statuses.map(name => ({
      name,
      count: this.service.cars().filter(car => car.status === name).length,
      color: statusColors[name]
    }));
  }
  get severityStats() {
    return (['Critical', 'High', 'Medium', 'Low'] as Severity[]).map(name => ({
      name,
      count: this.service.cars().filter(car => car.severity === name).length,
      color: severityColors[name]
    }));
  }
  get statusGradient() {
    const total = this.service.total();
    if (!total) return 'conic-gradient(#edf0f5 0 100%)';

    let offset = 0;
    const segments = this.statusStats.map(item => {
      const start = offset;
      offset += item.count / total * 100;
      return `${item.color} ${start}% ${offset}%`;
    });
    return `conic-gradient(${segments.join(', ')})`;
  }
  statusClass(s:string){return 'status-'+s.toLowerCase().replaceAll(' ','-');}
  severityClass(s:string){return 'severity-'+s.toLowerCase();}
}
