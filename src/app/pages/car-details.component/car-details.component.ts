import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CarService } from '../../services/car.service';

@Component({
  standalone:true, imports:[RouterLink],
  templateUrl: './car-details.component.html',
  styleUrl: './car-details.component.css'
})
export class CarDetailsComponent {
  service=inject(CarService); route=inject(ActivatedRoute);
  car=computed(()=>this.service.getById(this.route.snapshot.paramMap.get('id')??''));
  statusClass(s:string){return 'status-'+s.toLowerCase().replaceAll(' ','-');}
  severityClass(s:string){return 'severity-'+s.toLowerCase();}
}
