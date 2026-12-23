import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lookUpPlace, placeFromQuery } from './placeLookup';

const google = { label: 'Takashimaya', address: '391 Orchard Rd, Singapore 238873', lat: 1.3026, lng: 103.8347 };
const oneMap = { label: 'Pixel', address: '10 Central Exchange Green', postal: '138649', lat: 1.29, lng: 103.78 };
const down = async () => {
  throw new Error('down');
};

test('question-like searches are reduced to the place', () => {
  for (const q of [
    'Cheaper parking near Takashimaya',
    'Nearest parking near Takashimaya',
    'parking at Takashimaya',
    'where to park near Takashimaya',
    'cheapest car park near to Takashimaya',
    'Carparks around Takashimaya',
    '  Takashimaya ',
  ]) {
    assert.equal(placeFromQuery(q), 'Takashimaya', q);
  }
});

test('real place names are left alone', () => {
  for (const q of ['Parkway Parade', 'Park Lane', 'Parklane Shopping Mall', 'Fort Canning Park', 'Best Denki', 'The Star Vista', '536200', 'parking near me']) {
    assert.equal(placeFromQuery(q), q);
  }
});

test('Google answers first and OneMap is not called', async () => {
  const asked: string[] = [];
  const place = await lookUpPlace('Cheaper parking near Takashimaya', {
    places: async (q) => {
      asked.push(q);
      return google;
    },
    addresses: async () => assert.fail('OneMap should not be called'),
  });
  assert.deepEqual(asked, ['Takashimaya']);
  assert.equal(place?.postal, '238873');
});

test('OneMap is asked when Google finds nothing or fails', async () => {
  for (const places of [async () => null, down]) {
    assert.equal(await lookUpPlace('Pixel building', { places, addresses: async () => oneMap }), oneMap);
  }
});

test('"no such place" needs one source to have answered', async () => {
  assert.equal(await lookUpPlace('uoovgd', { places: async () => null, addresses: async () => null }), null);
  assert.equal(await lookUpPlace('uoovgd', { places: async () => null, addresses: down }), null);
  assert.equal(await lookUpPlace('uoovgd', { places: down, addresses: async () => null }), null);
  await assert.rejects(lookUpPlace('ION Orchard', { places: down, addresses: down }), /down/);
});
