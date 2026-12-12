import { Pipe, PipeTransform } from '@angular/core';

/** 2 → "2 s", 0.5 → "0,5 s". */
@Pipe({ name: 'segundos' })
export class SegundosPipe implements PipeTransform {
  transform(s: number): string {
    return `${s.toLocaleString('es-AR', { maximumFractionDigits: 1 })} s`;
  }
}
