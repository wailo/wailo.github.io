import { ScriptContext } from '../../src/core'

export async function main(context: ScriptContext) {
  const simControls = context.controls
  const simProps = context.props
  const repositionWithAutopilot = context.repositionWithAutopilot
  const waitFor = context.waitFor
  const waitForCondition = context.waitForCondition
  const dataView = context.dataView
  // const plotView = context.plotView;
  const resetPanels = context.resetPanels
  const notifyUser = context.notifyUser
  // const checkPoint = context.checkPoint;

  resetPanels()
  simControls.simulation.set_flight_model_b747()
  simControls.simulation.set_simulation_pause(true)
  await waitFor(1000)

  // 📘 Introduction
  notifyUser(
    '📘 Lesson: Effect of Altitude on Lift',
    "🪂 In this lesson, we'll observe how lift changes with altitude, while maintaining constant Mach number.\n\n" +
      '✈️ Autopilot will maintain altitude and Mach.\n' +
      "We'll reposition to three different altitudes and take snapshots.\n\n" +
      '👀 Watch how lift coefficient (Cl) changes, even though speed (Mach) remains constant.\n' +
      "⏱ After each observation, the simulation will pause.\n▶️ Click resume when you're ready to continue.",
  )
  await waitForCondition(
    () => simControls.simulation.simulation_pause === false,
    0,
    200,
    600_000,
    true,
  )

  // 📊 Snapshot Storage
  let lowAltSnapshot, midAltSnapshot, highAltSnapshot

  // Function to capture and return snapshot
  const getAltitudeLiftSnapshot = async () => {
    const cl = simControls.flightModel.cl.toFixed(3)
    const aoa = simControls.flightModel.aoa_deg.toFixed(1)
    const pitch = simControls.flightModel.pitch_deg.toFixed(1)
    const speed = simControls.flightModel.speed_true_knots.toFixed(1)
    const mach = simControls.flightModel.speed_mach.toFixed(2)
    const altitude = simControls.flightModel.altitude_ft.toFixed(0)

    const snapshot = `📍 Altitude: ${altitude} ft\n🧭 Pitch: ${pitch}°\n🎯 AoA: ${aoa}°\n💨 TAS: ${speed} knots\n⚖️ Mach: ${mach}\n🪂 Cl: ${cl}`
    notifyUser('📊 Altitude Snapshot', snapshot)

    simControls.simulation.set_simulation_pause(true)
    await waitFor(1000)
    notifyUser(
      '📊 Altitude Snapshot',
      `${snapshot}\n\n⏸ Paused: Review the values above. Resume to continue.`,
    )
    await waitForCondition(
      () => simControls.simulation.simulation_pause === false,
      0,
      200,
      600_000,
      true,
    )

    return snapshot
  }

  // Function to stabilize at target altitude and Mach
  async function stabilizeAtAltitude(targetAltitude: number, targetMach: number) {
    simControls.flightModel.set_autopilot_master_switch(true)
    simControls.flightModel.set_autopilot_altitude_target(targetAltitude)
    simControls.flightModel.set_autopilot_speed_mach_target(targetMach)
    simControls.flightModel.set_autopilot_speed_mach_hold(true)
    simControls.flightModel.set_autopilot_altitude_hold(true)
    await waitFor(2000)
    simControls.simulation.set_simulation_speed(100)

    await waitForCondition(
      () =>
        Math.abs(simControls.flightModel.speed_mach - targetMach) < 0.001 &&
        Math.abs(simControls.flightModel.altitude_ft - targetAltitude) < 50,
      0,
      100,
      120_000,
      true,
    )

    simControls.simulation.set_simulation_speed(1)
    await waitFor(2000)
  }

  // ⚙️ Configuration
  let targetMach = 0.6
  // Reposition and start
  await repositionWithAutopilot(context, 10000, 330, 90)

  // Watch key data. Altitude, mach, speed, Pitch Angle, Angle of Attack (AoA), lift coefficient (Cl)
  notifyUser('Watching Key Data', 'Watching key data: Altitude, Mach, Speed, Pitch Angle, AoA, Cl')
  await waitFor(3000)
  dataView(simProps.altitude_ft, true)
  await waitFor(1000)
  dataView(simProps.pitch_deg, true)
  await waitFor(1000)
  dataView(simProps.speed_indicated_knots, true)
  await waitFor(1000)
  dataView(simProps.speed_mach, true)
  await waitFor(1000)
  dataView(simProps.aoa_deg, true)
  await waitFor(1000)
  dataView(simProps.cl, true)

  // 🛬 Low Altitude Snapshot
  await stabilizeAtAltitude(10000, targetMach)

  lowAltSnapshot = await getAltitudeLiftSnapshot()
  await waitFor(2000)

  // ✈️ Mid Altitude Snapshot
  await stabilizeAtAltitude(20000, targetMach)
  midAltSnapshot = await getAltitudeLiftSnapshot()
  await waitFor(2000)

  // 🛫 High Altitude Snapshot
  await stabilizeAtAltitude(30000, targetMach)
  highAltSnapshot = await getAltitudeLiftSnapshot()
  await waitFor(2000)

  // 🧠 Quiz
  notifyUser(
    '🧠 Quiz Time!',
    '❓ How did Cl (Lift Coefficient) change with altitude?\n' +
      '❓ Did AoA or pitch change noticeably?\n' +
      '💡 Why does Cl decrease even though Mach is constant?\n\n' +
      '📊 Review the snapshots below to help you answer:\n\n' +
      `📊 Low Altitude\n${lowAltSnapshot}\n\n` +
      `📊 Mid Altitude\n${midAltSnapshot}\n\n` +
      `📊 High Altitude\n${highAltSnapshot}\n\n`,
  )
}
