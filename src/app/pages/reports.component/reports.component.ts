import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CarService } from '../../services/car.service';

@Component({
  standalone:true,
  imports:[DecimalPipe],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css'
})
export class ReportsComponent {
  service=inject(CarService);
  monthly=this.service.monthlyCreated;
  severity=[{name:'Critical',color:'#e56b72'},{name:'High',color:'#e9a34b'},{name:'Medium',color:'#648ce8'},{name:'Low',color:'#43aa91'}];
  get plants(){return [...new Set(this.service.cars().map(c=>c.plant))];}
  get trendScale(){return Math.max(4,Math.ceil(Math.max(...this.monthly().map(month=>month.count))/4)*4);}
  get trendTicks(){return [4,3,2,1,0].map(step=>this.trendScale*step/4);}
  barHeight(value:number){return value/this.trendScale*100;}
  countSeverity(name:string){return this.service.cars().filter(c=>c.severity===name).length;}
  countPlant(name:string){return this.service.cars().filter(c=>c.plant===name).length;}
  print(){window.print();}
}
