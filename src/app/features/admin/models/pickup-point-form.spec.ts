import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';

import {
  AdminPickupPoint,
  PickupPointFormModel,
  deactivationMessage,
  noActivePointsWarning,
  pickupPointFormFrom,
  pickupPointFormSchema,
  toPickupPointColumns,
  toPickupPointRow,
} from './pickup-point-form';

const point: AdminPickupPoint = {
  id: 2,
  name: 'Paquetería Ceja',
  city: 'El Alto',
  address: 'Calle 1 de la Ceja',
  hours: 'Lun a vie 8:00 a 17:00',
  notice: '',
  fee: 3,
  mapsUrl: '',
  videoUrl: '',
  sortOrder: 1,
  active: true,
  openOrders: 0,
};

function errorsOf(model: PickupPointFormModel) {
  const pointForm = TestBed.runInInjectionContext(() => form(signal(model), pickupPointFormSchema));
  const messages = (field: keyof PickupPointFormModel) =>
    pointForm[field]()
      .errors()
      .map((error) => error.message);
  return {
    valid: pointForm().valid(),
    name: messages('name'),
    fee: messages('fee'),
    mapsUrl: messages('mapsUrl'),
  };
}

describe('pickup point form', () => {
  it('accepts a point with name, city, address and fee', () => {
    expect(errorsOf(pickupPointFormFrom(point, 5)).valid).toBe(true);
  });

  it('starts a new point empty, after the last one', () => {
    const model = pickupPointFormFrom(null, 5);

    expect(model.sortOrder).toBe(5);
    expect(errorsOf(model).name).toEqual(['Escribe el nombre']);
    expect(errorsOf(model).fee).toEqual(['Escribe el costo']);
  });

  it('keeps the fee between 0 and Bs 100 with cents at most', () => {
    const model = pickupPointFormFrom(point, 5);

    expect(errorsOf({ ...model, fee: -1 }).fee).toEqual(['No puede ser negativo']);
    expect(errorsOf({ ...model, fee: 2.555 }).fee).toEqual(['Usa como máximo 2 decimales']);
    expect(errorsOf({ ...model, fee: 0 }).valid).toBe(true);
  });

  it('takes the map and video links only as full https links', () => {
    const model = pickupPointFormFrom(point, 5);
    const linkError = ['Pega el enlace completo, que empiece con https://'];

    expect(errorsOf({ ...model, mapsUrl: 'maps.app.goo.gl/abc' }).mapsUrl).toEqual(linkError);
    expect(errorsOf({ ...model, mapsUrl: 'javascript:alert(1)' }).mapsUrl).toEqual(linkError);
    expect(errorsOf({ ...model, mapsUrl: ' https://maps.app.goo.gl/abc ' }).valid).toBe(true);
  });

  it('saves trimmed values', () => {
    const columns = toPickupPointColumns({
      ...pickupPointFormFrom(point, 5),
      name: '  Paquetería Ceja ',
      videoUrl: ' https://vm.tiktok.com/abc ',
    });

    expect(columns.name).toBe('Paquetería Ceja');
    expect(columns.fee).toBe(3);
    expect(columns.sort_order).toBe(1);
    expect(columns.video_url).toBe('https://vm.tiktok.com/abc');
  });
});

describe('pickup point list', () => {
  it('shows the city, name, fee, order and address', () => {
    expect(toPickupPointRow(point)).toEqual({
      id: 2,
      title: 'El Alto · Paquetería Ceja',
      detail: 'Bs 3 al recoger · Orden 1 · Calle 1 de la Ceja',
      active: true,
    });
  });

  it('warns how many open orders use a point before deactivating it', () => {
    expect(deactivationMessage(0)).toBe(
      'Ningún pedido abierto usa este punto. Los clientes ya no podrán elegirlo.',
    );
    expect(deactivationMessage(2)).toBe(
      '2 pedidos abiertos usan este punto. Se les seguirá mostrando esta dirección. Los clientes ya no podrán elegirlo.',
    );
  });

  it('warns when no point is active', () => {
    expect(noActivePointsWarning([point])).toBeNull();
    expect(noActivePointsWarning([{ ...point, active: false }])).toBe(
      'No hay puntos activos: los clientes solo verán el envío por encomienda.',
    );
  });
});
