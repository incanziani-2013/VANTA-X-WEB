import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/** Central GSAP registration so every module shares the same plugin setup. */
gsap.registerPlugin(ScrollTrigger)
export { gsap, ScrollTrigger }
