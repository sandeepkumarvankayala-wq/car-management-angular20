import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarService } from '../../services/car.service';
import { CarStatus } from '../../models/car.model';

@Component({
  standalone:true,
  imports:[FormsModule, RouterLink],
  templateUrl: './workflow.component.html',
  styleUrl: './workflow.component.css'
})
export class WorkflowComponent {
  service = inject(CarService);
  selectedCarId = signal(this.service.cars()[0]?.id ?? '');
  selectedCar = computed(() => this.service.cars().find(car => car.id === this.selectedCarId()));
  selectedStageIndex = computed(() => {
    const car = this.selectedCar();
    return car ? this.service.statuses.indexOf(car.status) : -1;
  });
  descriptions: Record<CarStatus, string> = {
    Draft: 'Record a new quality issue',
    Submitted: 'Submit the issue for review',
    Assigned: 'Assign an accountable owner',
    Containment: 'Apply immediate risk controls',
    'Root Cause': 'Identify the underlying cause',
    'Corrective Action': 'Implement permanent corrective actions',
    Verification: 'Confirm the action is effective',
    Closed: 'Approve and close the record'
  };

  selectCar(id: string) {
    this.selectedCarId.set(id);
  }

  count(stage:string){return this.service.cars().filter(c=>c.status===stage).length;}

  advance() {
    const car = this.selectedCar();
    const nextStage = this.service.statuses[this.selectedStageIndex() + 1];
    if (car && nextStage) this.service.updateStatus(car.id, nextStage);
  }
}
