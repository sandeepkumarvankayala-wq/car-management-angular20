import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarService } from '../../services/car.service';

@Component({
  standalone:true, imports:[FormsModule,RouterLink],
  templateUrl: './car-list.component.html',
  styleUrl: './car-list.component.css'
})
export class CarListComponent {
  service=inject(CarService); query=signal(''); status=signal(''); severity=signal('');
  filtered=computed(()=>this.service.cars().filter(c=>(`${c.id} ${c.title} ${c.owner}`.toLowerCase().includes(this.query().toLowerCase()))&&(!this.status()||c.status===this.status())&&(!this.severity()||c.severity===this.severity())));
  statusClass(s:string){return 'status-'+s.toLowerCase().replaceAll(' ','-');}
  severityClass(s:string){return 'severity-'+s.toLowerCase();}
}
