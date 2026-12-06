import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard.component/dashboard.component';
import { CarListComponent } from './pages/car-list.component/car-list.component';
import { CarDetailsComponent } from './pages/car-details.component/car-details.component';
import { CreateCarComponent } from './pages/create-car.component/create-car.component';
import { WorkflowComponent } from './pages/workflow.component/workflow.component';
import { ReportsComponent } from './pages/reports.component/reports.component';
import { UsersComponent } from './pages/users.component/users.component';
import { LoginComponent } from './pages/login.component/login.component';
import { RegisterComponent } from './pages/register.component/register.component';
import { redirectSignedInUser, requireDemoLogin } from './auth/demo-auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [redirectSignedInUser], title: 'Login | CARFlow' },
  { path: 'register', component: RegisterComponent, canActivate: [redirectSignedInUser], title: 'Register | CARFlow' },
  { path: '', component: DashboardComponent, canActivate: [requireDemoLogin], title: 'Dashboard | CARFlow' },
  { path: 'cars', component: CarListComponent, canActivate: [requireDemoLogin], title: 'CAR List | CARFlow' },
  { path: 'cars/new', component: CreateCarComponent, canActivate: [requireDemoLogin], title: 'Create CAR | CARFlow' },
  { path: 'cars/:id', component: CarDetailsComponent, canActivate: [requireDemoLogin], title: 'CAR Details | CARFlow' },
  { path: 'workflow', component: WorkflowComponent, canActivate: [requireDemoLogin], title: 'Workflow | CARFlow' },
  { path: 'reports', component: ReportsComponent, canActivate: [requireDemoLogin], title: 'Reports | CARFlow' },
  { path: 'users', component: UsersComponent, canActivate: [requireDemoLogin], title: 'Users | CARFlow' },
  { path: '**', redirectTo: '' }
];
