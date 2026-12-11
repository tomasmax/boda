import { describe, expect, it } from 'vitest';
import type { ResponseBody } from '../src/lib/rsvp-api';
import { initialPeople, sentPeople } from '../src/lib/rsvp-people';

describe('sentPeople', () => {
  it('keeps only the people who are coming, in order', () => {
    const list = [
      { fullName: 'Principal', coming: true },
      { fullName: 'Luis', coming: false },
      { fullName: 'Marta', coming: true },
    ];
    expect(sentPeople(list).map((p) => p.fullName)).toEqual(['Principal', 'Marta']);
  });
});

const invitation = { primaryGuest: 'Pablo Ruiz', companions: ['Luis Prueba', 'Marta Prueba'] };

describe('initialPeople (Personas step prefill)', () => {
  it('without a response: principal plus every named companion, all coming', () => {
    expect(initialPeople(invitation, null)).toEqual([
      { fullName: 'Pablo Ruiz', menu: 'adulto', allergies: '', coming: true, named: false },
      { fullName: 'Luis Prueba', menu: 'adulto', allergies: '', coming: true, named: true },
      { fullName: 'Marta Prueba', menu: 'adulto', allergies: '', coming: true, named: true },
    ]);
  });

  it('without companions: only the principal', () => {
    expect(initialPeople({ primaryGuest: 'Juan García', companions: [] }, null)).toEqual([
      { fullName: 'Juan García', menu: 'adulto', allergies: '', coming: true, named: false },
    ]);
  });

  it('a "no" response starts from the same cards, all coming', () => {
    const no: ResponseBody = { attending: false, people: [] };
    expect(initialPeople(invitation, no).map((p) => p.coming)).toEqual([true, true, true]);
  });

  it('marks named companions missing from a "yes" response as not coming', () => {
    const res: ResponseBody = {
      attending: true,
      transport: 'ida',
      people: [
        { fullName: 'Pablo Ruiz', role: 'principal', menu: 'adulto', allergies: '' },
        { fullName: 'Marta Prueba', role: 'acompanante', menu: 'infantil', allergies: 'gluten' },
      ],
    };
    expect(initialPeople(invitation, res)).toEqual([
      { fullName: 'Pablo Ruiz', menu: 'adulto', allergies: '', coming: true, named: false },
      { fullName: 'Luis Prueba', menu: 'adulto', allergies: '', coming: false, named: true },
      { fullName: 'Marta Prueba', menu: 'infantil', allergies: 'gluten', coming: true, named: true },
    ]);
  });

  it('keeps unnamed companions from the response after the named ones', () => {
    const res: ResponseBody = {
      attending: true,
      transport: 'ambos',
      people: [
        { fullName: 'Pablo Ruiz', role: 'principal', menu: 'adulto', allergies: '' },
        { fullName: 'Ana Pérez', role: 'acompanante', menu: 'vegetariano', allergies: 'frutos secos' },
        { fullName: 'Luis Prueba', role: 'acompanante', menu: 'adulto', allergies: '' },
      ],
    };
    expect(initialPeople(invitation, res)).toEqual([
      { fullName: 'Pablo Ruiz', menu: 'adulto', allergies: '', coming: true, named: false },
      { fullName: 'Luis Prueba', menu: 'adulto', allergies: '', coming: true, named: true },
      { fullName: 'Marta Prueba', menu: 'adulto', allergies: '', coming: false, named: true },
      { fullName: 'Ana Pérez', menu: 'vegetariano', allergies: 'frutos secos', coming: true, named: false },
    ]);
  });
});
