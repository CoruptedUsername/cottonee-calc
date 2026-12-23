import {Field} from './field';
import type {Generation} from './data/interface';
import type {Move} from './move';
import type {Pokemon} from './pokemon';
import type {Result} from './result';

import {calculateChampions} from './mechanics/champions';
import {calculateRBYGSC} from './mechanics/gen12';
import {calculateADV} from './mechanics/gen3';
import {calculateDPP} from './mechanics/gen4';
import {calculateBWXY} from './mechanics/gen56';
import {calculateSMSSSV} from './mechanics/gen789';
import {calculatePM} from './mechanics/paleomons';
import {calculateMH} from './mechanics/monsterhunter';
import {calculateTH} from './mechanics/touhoumons';
import {calculateBWFYB} from './mechanics/bestwishes';
import {calculateFEVGC} from './mechanics/fevgc';
import {calculateMEGASR} from './mechanics/megasrevisited';
import {calculateIF} from './mechanics/ironfist';
import {calculateGLACE} from './mechanics/glacemons';
import {calculateTM} from './mechanics/teramax';
import {calculatePUBDOM} from './mechanics/pubdom';
import {calculateCCVC} from './mechanics/ccvc';

const MECHANICS = [
  calculateChampions,
  calculateRBYGSC,
  calculateRBYGSC,
  calculateADV,
  calculateDPP,
  calculateBWXY,
  calculateBWXY,
  calculateSMSSSV,
  calculateSMSSSV,
  calculateSMSSSV,
  calculateRBYGSC, // Jumpstarted
  calculateBWFYB, // Best Wishes
  calculateTH, // Touhoumons
  calculateMH, // Monster Hunter
  calculateSMSSSV, // Six by Six
  calculateSMSSSV, // Tier Sovereign
  calculatePM, // Paleomons
  calculateSMSSSV, // DNU
  calculateSMSSSV, // BC A
  calculateSMSSSV, // BC C
  calculateFEVGC, // FE VGC
  calculateSMSSSV, // MMM4
  calculateMEGASR, // Megas Revisited
  calculateIF, // Iron Fist
  calculateSMSSSV, // FE SV
  calculateSMSSSV, // BC D
  calculateGLACE, // Glacemons
  calculateTM, //
  calculatePUBDOM, // Teramax
  calculateCCVC,
]; // NewGenChange

export function calculate(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field?: Field,
) {
  return MECHANICS[gen.num](
    gen,
    attacker.clone(),
    defender.clone(),
    move.clone(),
    field ? field.clone() : new Field()
  );
}
