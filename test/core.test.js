import test from 'node:test';
import assert from 'node:assert/strict';
import {spring,zone,clamp,seeded,coats} from '../core.js';
test('clamp bounds',()=>{assert.equal(clamp(-1,0,1),0);assert.equal(clamp(2,0,1),1)});
test('interaction regions',()=>{assert.equal(zone(260,300),'head');assert.equal(zone(500,300),'back');assert.equal(zone(840,410),'tail');assert.equal(zone(10,20),null)});
test('spring converges and returns',()=>{let s={x:0,v:0};for(let i=0;i<240;i++)spring(s,12,1/60);assert.ok(Math.abs(s.x-12)<.01);for(let i=0;i<240;i++)spring(s,0,1/60);assert.ok(Math.abs(s.x)<.01)});
test('deterministic fur and coat count',()=>{const a=seeded(42),b=seeded(42);assert.equal(a(),b());assert.equal(a(),b());assert.equal(coats.length,13)});
