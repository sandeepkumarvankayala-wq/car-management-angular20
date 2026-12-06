import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CarService, TeamRole } from '../../services/car.service';

@Component({
  standalone:true,
  imports:[FormsModule, RouterLink],
  templateUrl: './users.component.html',
  styleUrl: './users.component.css'
})
export class UsersComponent {
  private readonly service = inject(CarService);
  private readonly route = inject(ActivatedRoute);
  readonly userSearch = toSignal(
    this.route.queryParamMap.pipe(map(params => params.get('search') ?? '')),
    { initialValue: this.route.snapshot.queryParamMap.get('search') ?? '' }
  );
  users = computed(() => {
    const query = this.userSearch().trim().toLocaleLowerCase();
    return this.service.people().filter(user =>
      !query || [user.name, user.email, user.role].some(value => value.toLocaleLowerCase().includes(query))
    );
  });
  inviteOpen = signal(false);
  inviteError = signal('');
  inviteForm = { name: '', email: '', role: 'Car.Initiator' as TeamRole };
  readonly permissionsByRole: Record<TeamRole, string[]> = {
    'Car.Initiator': [
      'Create CAR',
      'Edit own CAR in Draft',
      'Open CAR',
      'View all CARs'
    ],
    'Car.Owner': [
      'Inherits Car.Initiator permissions',
      'Record containment',
      'Record root cause analysis',
      'Record corrective action on assigned CARs'
    ],
    'Car.Approver': [
      'Inherits Car.Owner permissions',
      'Verify and close CAR',
      'Reject CAR with a comment',
      'Cancel CAR with a comment',
      'Reassign the CAR Owner'
    ]
  };

  openInvite() {
    this.inviteError.set('');
    this.inviteOpen.set(true);
  }

  closeInvite() {
    this.inviteOpen.set(false);
    this.inviteError.set('');
  }

  invite() {
    const invited = this.service.inviteUser(this.inviteForm);
    if (!invited) {
      this.inviteError.set('A user with this email address has already been invited.');
      return;
    }

    this.inviteForm = { name: '', email: '', role: 'Car.Initiator' };
    this.closeInvite();
  }
}
