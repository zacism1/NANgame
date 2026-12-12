import * as T from 'three'
import { box, oval, group, glow, cylinder } from './models.js'
import { batch, halo } from './yard.js'
import { finish } from './materials.js'

// Fictional correctional-issue sidearm, rendered as a first-person game prop.
export function sidearm(camera) {
  const gun = group(camera)
  const shell = group(gun)
  const steel = finish(3, 0xe7f0fa, 0.37, 0.44, 0.006)
  const black = finish(3, 0x808488, 0.71, 0.18, 0.007)
  const rubber = finish(3, 0x4f5058, 0.89, 0.04, 0.019)
  const ridge = finish(3, 0xeeeeee, 0.48, 0.33, 0.013)
  const glove = finish(3, 0x68605c, 0.87, 0.02, 0.016)
  const white = glow(0xffe8bc)
  const copper = finish(3, 0xffae67, 0.46, 0.26)
  box(shell, black, 0, -0.049, -0.108, 0.113, 0.085, 0.426, 0.015)
  box(shell, steel, 0, 0.016, -0.116, 0.114, 0.113, 0.448, 0.013)
  box(shell, black, 0, 0.071, -0.117, 0.079, 0.006, 0.399, 0.003)
  box(shell, steel, 0, 0.074, -0.134, 0.065, 0.005, 0.22)
  box(shell, black, 0, 0.02, 0.108, 0.087, 0.073, 0.011, 0.008)
  box(shell, rubber, 0, 0.023, 0.114, 0.071, 0.062, 0.009, 0.008)
  box(shell, black, 0, -0.053, 0.106, 0.12, 0.025, 0.049, 0.009)
  for (let i = 0; i < 10; i++) box(shell, steel, 0, -0.001 + 0.005 * i, 0.119, 0.059, 0.0016, 0.002)
  for (const sign of [-1, 1]) {
    box(shell, ridge, sign * 0.051, 0.057, -0.122, 0.009, 0.029, 0.427, 0.003).rotation.z = sign * -0.71
    for (let i = 0; i < 9; i++) {
      const z = 0.089 - i * 0.01
      box(shell, rubber, sign * 0.057, 0.013, z, 0.003, 0.077, 0.006, 0.001).rotation.x = 0.28
    }
    box(shell, black, sign * 0.032, 0.086, 0.072, 0.029, 0.034, 0.032, 0.005)
    box(shell, white, sign * 0.032, 0.088, 0.089, 0.009, 0.009, 0.002, 0.001)
    box(shell, black, sign * 0.059, -0.046, -0.021, 0.009, 0.023, 0.132, 0.004)
    cylinder(shell, ridge, sign * 0.061, -0.048, -0.116, 0.009, 0.009, 0.006).rotation.z = Math.PI / 2
    cylinder(shell, black, sign * 0.065, -0.048, -0.116, 0.005, 0.005, 0.004, 6).rotation.z =
      Math.PI / 2
  }
  box(shell, black, 0, 0.083, -0.302, 0.014, 0.025, 0.032, 0.004)
  box(shell, white, 0, 0.086, -0.285, 0.008, 0.011, 0.002)
  box(shell, rubber, 0, 0.073, -0.064, 0.066, 0.007, 0.074, 0.003)
  box(shell, steel, 0.004, 0.077, -0.063, 0.047, 0.004, 0.063)
  box(shell, copper, -0.021, 0.078, -0.063, 0.005, 0.002, 0.057)
  box(shell, black, 0, -0.126, 0.024, 0.105, 0.19, 0.14, 0.02).rotation.x = -0.27
  const hand = group(shell, 0.027, -0.147, 0.078)
  hand.rotation.z = -0.15
  oval(hand, glove, 0.012, -0.012, 0.01, 0.091, 0.101, 0.112)
  for (let i = 0; i < 3; i++) {
    const finger = group(hand, -0.067, 0.04 - 0.036 * i, -0.088)
    finger.rotation.z = 0.15
    oval(finger, glove, 0, 0, 0, 0.044, 0.026, 0.081)
    oval(finger, rubber, -0.016, 0.001, -0.016, 0.032, 0.026, 0.044)
  }
  oval(hand, glove, -0.071, 0.036, 0.006, 0.039, 0.04, 0.113).rotation.y = 0.58
  box(hand, black, 0.039, -0.043, 0.093, 0.096, 0.106, 0.045, 0.017)
  cylinder(hand, rubber, 0.067, -0.087, 0.14, 0.105, 0.107, 0.1, 24).rotation.x = -1.03
  cylinder(hand, 0xa8451c, 0.103, -0.153, 0.216, 0.11, 0.137, 0.21, 24).rotation.x = -1.03
  batch(shell)
  const flash = halo(gun, 0, 0.053, -0.42, 0xffad4b, 0.44)
  return { gun, flash }
}
