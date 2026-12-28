<template>
  <div
    ref="fullscreenContainer"
    class="container relative flex h-screen max-w-full flex-col gap-1 bg-simBackground p-1"
    :class="`layout-${layout}`"
  >
    <div
      v-if="!sim_module_loaded"
      class="sim-loading-overlay absolute inset-0 z-50 flex items-center justify-center bg-primary text-secondary"
      role="status"
      aria-live="polite"
      :aria-label="loadingStatus"
    >
      <div class="flex min-w-52 flex-col items-center gap-4 px-6 text-center">
        <div class="sim-loading-matrix" aria-hidden="true">
          <span v-for="dot in 25" :key="dot" class="sim-loading-dot"></span>
        </div>

        <div class="space-y-1">
          <div class="text-xs font-medium tracking-widest">Loading</div>
          <div class="min-h-4 text-[10px] text-mutedText">{{ loadingStatus }}</div>
        </div>

        <div class="h-px w-52 overflow-hidden bg-secondary/20">
          <div
            class="h-full bg-panelActive transition-[width] duration-150"
            :class="loadingProgress === null ? 'sim-loading-indeterminate' : ''"
            :style="loadingProgress === null ? undefined : { width: `${loadingProgress}%` }"
          ></div>
        </div>

        <div v-if="loadingProgress !== null" class="text-[10px] tabular-nums text-mutedText">
          {{ loadingProgress }}%
          <template v-if="loadingDownloadedBytes !== null && loadingTotalBytes !== null">
            · {{ formatMegabytes(loadingDownloadedBytes) }} /
            {{ formatMegabytes(loadingTotalBytes) }} MB
          </template>
          <template v-else-if="loadingDownloadedBytes !== null">
            · {{ formatMegabytes(loadingDownloadedBytes) }} MB
          </template>
        </div>
      </div>
    </div>

    <ResizableSimLayout
      class="min-h-0 flex-1"
      ref="resizableLayoutRef"
      :layout="layout"
      :maximized-panel="maximizedPanelId"
      :pilot-console-open="pilotConsoleOpen"
      :pilot-plots-open="pilotPlotsOpen"
      :pilot-autopilot-open="pilotAutopilotOpen"
      :pilot-nav-open="pilotNavOpen"
      :pilot-radio-open="pilotRadioOpen"
      :closed-panels="instructorClosedPanels"
      :stage-count="openStage.length"
    >
      <template #cockpit>
        <!-- Panel 1 -->
        <Panel
          panel-id="cockpit"
          translucent
          @click="focusCockpitCanvas"
          @header-dblclick="togglePanelMaximize"
          :status="simulationStatus"
          :flash="
            FlightSimModule?.simulation.simulation_pause ||
            FlightSimModule?.flightModel.damaged ||
            (pilotAttentionPulse && pilotAttention === 'instruments')
          "
          :active="
            FlightSimModule?.simulation.simulation_pause ||
            FlightSimModule?.flightModel.damaged ||
            pilotAttention === 'instruments'
          "
        >
          <template #Cockpit>
            <div class="relative w-full h-full overflow-hidden">
              <!-- Background map -->
              <OpenLayersMap
                v-if="sim_module_loaded && (isVisuals || isMapOpen)"
                ref="openLayersMapRef"
                :visible="isVisuals"
                :lat="FlightSimModule.flightModel.latitude"
                :lon="FlightSimModule.flightModel.longitude"
                :alt-ft="mapAltitudeFt()"
                :heading-deg="FlightSimModule.flightModel.yaw_deg"
                :pitch-deg="FlightSimModule.flightModel.pitch_deg"
                :bank-deg="FlightSimModule.flightModel.bank_deg"
                @set-map="simFunctions.setMap"
                class="absolute inset-0 w-full h-full z-0"
              />

              <!-- Cockpit overlay -->
              <div
                id="fullscreen-container"
                class="absolute inset-0 z-10 flex w-full h-full bg-transparent pointer-events-none"
              >
                <div
                  id="canvas-container"
                  ref="canvasContainerRef"
                  :class="['h-full', isMapOpen ? 'w-[65%]' : 'w-full']"
                >
                  <canvas
                    id="canvas"
                    class="emscripten bg-transparent h-full w-full"
                    @contextmenu.prevent
                    tabindex="-1"
                  ></canvas>
                </div>
              </div>

              <CockpitControls
                v-if="sim_module_loaded"
                :pfd-group="cockpitPfdGroup"
                :six-group="cockpitSixGroup"
                :nfd-control="cockpitNfdControl"
                :utility-controls="cockpitUtilityControls"
                :audio-control="cockpitAudioControl"
                :map-control="cockpitMapControl"
                :visuals-control="cockpitVisualsControl"
                :airport-control="cockpitAirportControl"
                :theme-control="cockpitThemeControl"
                :fullscreen-control="cockpitFullscreenControl"
                :layout-controls="cockpitLayoutControls"
              />
            </div>
          </template>
          <template #Keyboard-Commands>
            <CockpitKeyboardCommands :aircraft-type="activeAircraftType" />
          </template>
        </Panel>
      </template>
      <template #stage>
        <div
          v-if="sim_module_loaded && isPilotMode"
          class="pilot-stage flex h-full w-full min-h-0 min-w-0 gap-px"
        >
          <div
            v-for="panelId in openStage"
            :key="panelId"
            class="pilot-stage-slot flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
            @keydown.esc="closeStagePanel(panelId)"
          >
            <SurfaceHost surface="controls" v-if="panelId === 'controls'" />
            <SurfaceHost surface="joystick" v-else-if="panelId === 'joystick'" />
            <SurfaceHost surface="airport" v-else-if="panelId === 'airport'" />
            <SurfaceHost surface="classroom" v-else-if="panelId === 'classroom'" />
            <SurfaceHost surface="learningmodules" v-else-if="panelId === 'lessons'" />
            <Panel
              v-else-if="panelId === 'airflow'"
              :status="`${1000 / update_interval_ms} HZ`"
              class="h-full"
            >
              <template #header-actions>
                <button
                  type="button"
                  class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
                  title="Hide airflow"
                  aria-label="Hide airflow"
                  @click.stop="closeStagePanel('airflow')"
                >
                  ×
                </button>
              </template>
              <template #Airflow>
                <Airflow
                  v-if="sim_module_loaded"
                  class="h-full w-full"
                  :sim-props="allSimProps"
                  :lift-coefficient="airflowState.liftCoefficient"
                  :max-angle-of-attack="airflowState.maxAngleOfAttack"
                  :stalling="airflowState.stalling"
                />
              </template>
            </Panel>
            <Panel v-else-if="panelId === 'whiteboard'" status="READY" class="h-full">
              <template #header-actions>
                <button
                  type="button"
                  class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
                  title="Hide whiteboard"
                  aria-label="Hide whiteboard"
                  @click.stop="closeStagePanel('whiteboard')"
                >
                  ×
                </button>
              </template>
              <template #Whiteboard>
                <Whiteboard
                  ref="whiteBoardComponentRef"
                  v-if="sim_module_loaded"
                  class="w-full h-full"
                  @history-updated="handleWhiteboardHistory"
                />
              </template>
            </Panel>
          </div>
        </div>
      </template>
      <template #realtime>
        <!-- Panel 2 -->
        <SurfaceHost surface="realtime" />
      </template>
      <template #simulation>
        <!-- Panel 3 -->
        <SurfaceHost surface="simulation" />
      </template>
      <template #learningmodules>
        <!-- Host for the single lesson surface, mounted once at the root. -->
        <SurfaceHost surface="learningmodules" />
      </template>
      <template #autopilot>
        <!-- Panel 5 -->
        <SurfaceHost surface="autopilot" />
      </template>
      <template #nav>
        <SurfaceHost surface="nav" />
      </template>
      <template #radio>
        <SurfaceHost surface="radio" />
      </template>
      <template #flightmodel>
        <!-- Panel 6 -->
        <SurfaceHost surface="flightmodel" />
      </template>
      <template #classroom>
        <!-- Panel 7 -->
        <SurfaceHost surface="classroom" />
      </template>
      <template #prompt>
        <!-- Panel 8 -->
        <SurfaceHost surface="prompt" />
      </template>
    </ResizableSimLayout>

    <!-- Panel surfaces are mounted once here and teleported into the active
         layout host. A layout change moves the same instance instead of
         destroying its state. -->
    <SurfacePortal surface="realtime">
      <Panel
        panel-id="realtime"
        @header-dblclick="togglePanelMaximize"
        :status="`${1000 / update_interval_ms} HZ`"
        :active="pilotAttention === 'plots'"
        :flash="pilotAttentionPulse && pilotAttention === 'plots'"
        :hidden-tabs="isPilotMode ? ['Airflow'] : []"
        class="gap-1"
      >
        <template #header-actions>
          <button
            type="button"
            class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
            title="Close flight data"
            aria-label="Close flight data"
            @click.stop="closePanel('realtime')"
          >
            ×
          </button>
        </template>
        <template #Flight-Data>
          <SimDataDisplay
            ref="dataDisplayRef"
            :simProps="allSimProps"
            :plotPause="FlightSimModule.simulation.simulation_pause"
            :plotUpdateIntervals="update_interval_ms"
            v-if="sim_module_loaded"
            @set-data-view="simFunctions.setDataView"
            @set-plot-view="simFunctions.setPlotView"
            @replace-plot="simFunctions.replacePlot"
            @remove-plot="simFunctions.removePlot"
          />
        </template>
        <template #Airflow="{ active }">
          <Airflow
            v-if="sim_module_loaded && active"
            class="h-full w-full"
            :sim-props="allSimProps"
            :lift-coefficient="airflowState.liftCoefficient"
            :max-angle-of-attack="airflowState.maxAngleOfAttack"
            :stalling="airflowState.stalling"
          />
        </template>
      </Panel>
    </SurfacePortal>

    <SurfacePortal surface="simulation">
      <Panel
        panel-id="simulation"
        @header-dblclick="togglePanelMaximize"
        v-if="sim_module_loaded"
        :status="
          FlightSimModule.simulation.simulation_pause
            ? `PAUSED`
            : FlightSimModule.simulation.simulation_speed == 1
              ? `RUNNING`
              : `${FlightSimModule.simulation.simulation_speed}x`
        "
        :active="
          FlightSimModule.simulation.simulation_pause ||
          FlightSimModule.simulation.simulation_speed != 1
        "
        :flash="FlightSimModule.simulation.simulation_pause"
      >
        <template #header-actions>
          <button
            type="button"
            class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
            title="Close simulation"
            aria-label="Close simulation"
            @click.stop="closePanel('simulation')"
          >
            ×
          </button>
        </template>
        <template #Simulation>
          <div v-if="sim_module_loaded" class="w-full h-full grid grid-cols-3 gap-1">
            <template v-for="input in simulationPanelControls" :key="input.id">
              <!-- Boolean & Void -->
              <wButton
                v-if="['boolean', 'void'].includes(input.type)"
                :buttonLabel="input.label"
                :buttonClick="() => input.setterFunc?.()"
                :button-state="input?.inputValue as boolean"
                :momentary="input.type === 'void'"
                class="border border-simElementBorder/75"
              />

              <!-- Everything else -->
              <ButtonSwitch
                v-if="['string', 'number'].includes(input.type)"
                :buttonLabel="input.label"
                :buttonClick="() => input.setterFunc?.()"
                :textInput="input?.inputValue"
                :inputChange="input.setterFunc"
                :button-state="input.type === 'boolean' && input?.inputValue == 1"
                :inputMin="input.min"
                :inputMax="input.max"
                :inputStep="input.step"
                class="border border-simElementBorder/75"
              />
              <label
                v-else-if="input.type === 'enum' && input.enumValues"
                class="enum-control relative flex min-w-0 cursor-pointer items-stretch border border-simElementBorder/75 bg-simInputBackground text-secondary"
                @click="openEnumPicker"
              >
                <select
                  class="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent px-1 text-secondary outline-none"
                  :value="input.inputValue"
                  @change="
                    (e) => {
                      const value = (e.target as HTMLSelectElement).value
                      const selected = input.enumValues?.find((v) => String(v.enumValue) === value)
                      input.setterFunc?.(selected?.enumValue)
                    }
                  "
                >
                  <option
                    v-for="value in input.enumValues"
                    :key="value.enumName"
                    :value="String(value.enumValue)"
                  >
                    {{ value.enumName }}
                  </option>
                </select>
                <span class="enum-chevron" aria-hidden="true">⌄</span>
              </label>
            </template>
          </div>
        </template>
      </Panel>
    </SurfacePortal>

    <SurfacePortal surface="autopilot">
      <Panel
        panel-id="autopilot"
        @header-dblclick="togglePanelMaximize"
        v-if="sim_module_loaded"
        :status="autopilotEngaged ? 'Engaged' : 'Disengaged'"
        :active="autopilotEngaged"
      >
        <template #header-actions>
          <button
            type="button"
            class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
            title="Close autopilot"
            aria-label="Close autopilot"
            @click.stop="closePanel('autopilot')"
          >
            ×
          </button>
        </template>
        <template #Autopilot>
          <div class="w-full h-full">
            <div class="avionics-control-grid">
              <button-switch
                v-if="sim_module_loaded"
                v-for="(input, i) in autopilotControls"
                :key="i"
                class="w-full"
                :buttonClick="(_e: MouseEvent) => input.stateCommand.setterFunc?.()"
                :buttonState="input.stateCommand?.inputValue as boolean"
                :buttonLabel="input.label.replace('Hold', '').replace('Angle', '').trim()"
                :textInput="input.targetCommand?.inputValue"
                :inputChange="input.targetCommand?.setterFunc"
                :inputMin="input.targetCommand?.min"
                :inputMax="input.targetCommand?.max"
                :inputStep="input.targetCommand?.step"
              ></button-switch>
            </div>
          </div>
        </template>
      </Panel>
    </SurfacePortal>

    <SurfacePortal surface="nav">
      <Panel
        panel-id="nav"
        @header-dblclick="togglePanelMaximize"
        v-if="sim_module_loaded"
        :status="navigationStatus"
      >
        <template #header-actions>
          <button
            type="button"
            class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
            title="Close navigation"
            aria-label="Close navigation"
            @click.stop="closePanel('nav')"
          >
            ×
          </button>
        </template>
        <template #Nav>
          <div class="w-full h-full">
            <div class="avionics-control-grid">
              <template v-for="input in navigationControls" :key="input.id">
                <label
                  v-if="input.type === 'enum' && input.enumValues"
                  class="enum-control relative flex min-w-0 cursor-pointer items-stretch border border-simElementBorder/75 bg-simInputBackground text-secondary"
                  @click="openEnumPicker"
                >
                  <span class="flex min-w-0 flex-1 items-center truncate pl-1 font-medium">
                    {{ input.label }}
                  </span>
                  <select
                    class="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent px-1 text-secondary outline-none"
                    :aria-label="input.label"
                    :value="input.inputValue"
                    @change="
                      (e) => {
                        const value = (e.target as HTMLSelectElement).value
                        const selected = input.enumValues?.find(
                          (v) => String(v.enumValue) === value,
                        )
                        input.setterFunc?.(selected?.enumValue)
                      }
                    "
                  >
                    <option
                      v-for="value in input.enumValues"
                      :key="value.enumName"
                      :value="String(value.enumValue)"
                    >
                      {{ value.enumName }}
                    </option>
                  </select>
                  <span class="enum-chevron" aria-hidden="true">⌄</span>
                </label>
                <wButton
                  v-else-if="['boolean', 'void'].includes(input.type)"
                  :buttonLabel="input.label"
                  :buttonClick="() => input.setterFunc?.()"
                  :button-state="input.inputValue as boolean"
                  :momentary="input.type === 'void'"
                  class="border border-simElementBorder/75"
                />
                <ButtonSwitch
                  v-else-if="['string', 'number'].includes(input.type)"
                  :buttonLabel="input.label"
                  :textInput="input.inputValue"
                  :inputChange="input.setterFunc"
                  :inputMin="input.min"
                  :inputMax="input.max"
                  :inputStep="input.step"
                  class="w-full"
                />
              </template>
            </div>
          </div>
        </template>
      </Panel>
    </SurfacePortal>

    <SurfacePortal surface="radio">
      <Panel
        panel-id="radio"
        @header-dblclick="togglePanelMaximize"
        v-if="sim_module_loaded"
        :status="radioStatus"
      >
        <template #header-actions>
          <button
            type="button"
            class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
            title="Close radio"
            aria-label="Close radio"
            @click.stop="closePanel('radio')"
          >
            ×
          </button>
        </template>
        <template #Radio>
          <div class="w-full h-full">
            <div class="avionics-control-grid">
              <template v-for="input in radioControls" :key="input.id">
                <label
                  v-if="input.type === 'enum' && input.enumValues"
                  class="enum-control relative flex min-w-0 cursor-pointer items-stretch border border-simElementBorder/75 bg-simInputBackground text-secondary"
                  @click="openEnumPicker"
                >
                  <span class="flex min-w-0 flex-1 items-center truncate pl-1 font-medium">
                    {{ input.label }}
                  </span>
                  <select
                    class="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent px-1 text-secondary outline-none"
                    :aria-label="input.label"
                    :value="input.inputValue"
                    @change="
                      (e) => {
                        const value = (e.target as HTMLSelectElement).value
                        const selected = input.enumValues?.find(
                          (v) => String(v.enumValue) === value,
                        )
                        input.setterFunc?.(selected?.enumValue)
                      }
                    "
                  >
                    <option
                      v-for="value in input.enumValues"
                      :key="value.enumName"
                      :value="String(value.enumValue)"
                    >
                      {{ value.enumName }}
                    </option>
                  </select>
                  <span class="enum-chevron" aria-hidden="true">⌄</span>
                </label>
                <wButton
                  v-else-if="['boolean', 'void'].includes(input.type)"
                  :buttonLabel="input.label"
                  :buttonClick="() => input.setterFunc?.()"
                  :button-state="input.inputValue as boolean"
                  :momentary="input.type === 'void'"
                  class="border border-simElementBorder/75"
                />
                <ButtonSwitch
                  v-else-if="['string', 'number'].includes(input.type)"
                  class="w-full"
                  :buttonLabel="input.label"
                  :textInput="input.inputValue"
                  :inputChange="input.setterFunc"
                  :inputMin="input.min"
                  :inputMax="input.max"
                  :inputStep="input.step"
                ></ButtonSwitch>
              </template>
            </div>
          </div>
        </template>
      </Panel>
    </SurfacePortal>

    <SurfacePortal surface="airport">
      <AirportSurface
        v-if="isPilotMode && sim_module_loaded"
        :airport="airportView"
        :layers="airportLayers"
        :aircraft-type="activeAircraftType"
        :airport-control="airportControl"
        @select-airport="selectAirport"
        @select-approach="selectAirportApproach"
        @reposition-approach="repositionApproach"
        @set-approach-course="setApproachCourse"
        @set-approach-glideslope="setApproachGlideslope"
        @toggle-layer="toggleAirportLayer"
        @set-airport-visible="setAirportWorldVisible"
        @close="closeStagePanel('airport')"
      />
    </SurfacePortal>

    <SurfacePortal surface="flightmodel">
      <FlightModelSurface
        v-if="sim_module_loaded"
        panel-id="flight-model"
        :status="activeAircraftType"
        :airport-status="airportStatus(airportView)"
        :groups="groupedSimProps"
        :joystick-props="joystickProps"
        @maximize="togglePanelMaximize"
        @close="closePanel('flightmodel')"
        @joystick-input="handleJoystickInput"
      >
        <template #airport>
          <AirportBody
            :airport="airportView"
            :layers="airportLayers"
            :aircraft-type="activeAircraftType"
            :airport-control="airportControl"
            @select-airport="selectAirport"
            @select-approach="selectAirportApproach"
            @reposition-approach="repositionApproach"
            @set-approach-course="setApproachCourse"
            @set-approach-glideslope="setApproachGlideslope"
            @toggle-layer="toggleAirportLayer"
            @set-airport-visible="setAirportWorldVisible"
          />
        </template>
      </FlightModelSurface>
    </SurfacePortal>

    <SurfacePortal surface="controls">
      <ControlsSurface
        v-if="sim_module_loaded"
        :groups="groupedSimProps"
        :status="activeAircraftType"
        @close="closeStagePanel('controls')"
      />
    </SurfacePortal>

    <SurfacePortal surface="joystick">
      <JoystickSurface
        v-if="sim_module_loaded"
        :joystick-props="joystickProps"
        :status="activeAircraftType"
        @close="closeStagePanel('joystick')"
        @joystick-input="handleJoystickInput"
      />
    </SurfacePortal>

    <SurfacePortal surface="classroom">
      <ClassroomSurface
        ref="classroomComponentRef"
        :variant="isPilotMode ? 'drawer' : 'panel'"
        :sim-module-loaded="sim_module_loaded"
        :account-authenticated="isAccountAuthenticated"
        :account-name="accountName"
        :licence-state="licenceState"
        :licence-detail="licenceDetail"
        :online="classRoomComponentState"
        :room-id="classRoomId"
        :hand-attention="classroomHandAttention"
        :data-display-ready="Boolean(dataDisplayRef)"
        @login="handleClassroomLogin"
        @logout="handleClassroomLogout"
        @maximize="togglePanelMaximize('classroom')"
        @close="closeSurfacePanel('classroom')"
        @api-data="handleClassroomApiData"
        @api-script="handleClassroomApiScript"
        @whiteboard="handleClassroomWhiteboard"
        @instructor-command="handleInstructorCommand"
        @announcement="handleClassroomAnnouncement"
        @exercise-start="handleClassroomExerciseStart"
        @exercise-stop="editorComponentRef?.reset()"
        @connection="(online: boolean) => (classRoomComponentState = online)"
        @room="(roomId: string) => (classRoomId = roomId)"
        @hand-attention="(pending: boolean) => (classroomHandAttention = pending)"
      />
    </SurfacePortal>

    <SurfacePortal surface="learningmodules">
      <LearningModulesSurface
        v-if="sim_module_loaded"
        ref="editorComponentRef"
        :variant="isPilotMode ? 'drawer' : 'panel'"
        panel-id="learning-modules"
        :context-object="FlightSimModule"
        :sim-props="flightModelProps"
        :is-dark-mode="isDarkMode"
        :aircraft-type="activeAircraftType"
        :utility-funcs="lessonUtilityFuncs"
        :status="scriptComponentStatus"
        :active="scriptComponentStatus != 'IDLE'"
        @maximize="togglePanelMaximize"
        @start="handleLessonStart"
        @reset="handleLessonReset"
        @error="handleLessonError"
        @close="closeSurfacePanel('lessons')"
      />
    </SurfacePortal>

    <SurfacePortal surface="prompt">
      <Panel
        panel-id="prompt"
        @header-dblclick="togglePanelMaximize"
        :status="userActionPending ? 'ACTION' : 'READY'"
        :active="userActionPending || pilotAttention === 'console'"
        :flash="
          userActionPending ||
          promptAttention ||
          (pilotAttentionPulse && pilotAttention === 'console')
        "
        :hidden-tabs="isPilotMode ? ['whiteboard'] : []"
      >
        <template #header-actions>
          <button
            type="button"
            class="flex h-full flex-none items-center px-1.5 text-sm leading-none text-secondary hover:text-panelActive"
            title="Close console"
            aria-label="Close console"
            @click.stop="closePanel('prompt')"
          >
            ×
          </button>
        </template>
        <template #Console>
          <MarkDown
            ref="markdownRef"
            class="w-full h-full"
            @action-pending="userActionPending = $event"
            @latest="handleLatestPrompt"
          />
        </template>
        <template #whiteboard>
          <Whiteboard
            ref="whiteBoardComponentRef"
            v-if="sim_module_loaded"
            class="w-full h-full"
            @history-updated="handleWhiteboardHistory"
          />
        </template>
      </Panel>
    </SurfacePortal>

    <!-- Instructor layout: closed panels stay mounted; this strip restores them. -->
    <div
      v-if="sim_module_loaded && !isPilotMode && instructorClosedPanels.length > 0"
      class="flex flex-none flex-wrap items-center gap-1.5 border border-panelBorder bg-panelHeaderBackground px-2 py-1 text-xs text-secondary"
    >
      <span class="uppercase tracking-wide">Closed panels</span>
      <button
        v-for="closedId in instructorClosedPanels"
        :key="closedId"
        type="button"
        class="border border-simElementBorder/75 px-1.5 uppercase tracking-wide hover:bg-panelActive/20"
        :title="`Show ${instructorPanelLabels[closedId] ?? closedId}`"
        @click="reopenInstructorPanel(closedId)"
      >
        {{ instructorPanelLabels[closedId] ?? closedId }}
      </button>
      <button
        type="button"
        class="border border-simElementBorder/75 px-1.5 uppercase tracking-wide hover:bg-panelActive/20"
        title="Show all closed panels"
        @click="reopenAllInstructorPanels()"
      >
        Show all
      </button>
    </div>

    <MissionHUD
      v-if="sim_module_loaded && isPilotMode"
      :message-title="latestPrompt.title"
      :message-text="latestPrompt.text"
      :pending="userActionPending"
      :console-open="pilotConsoleOpen"
      :plots-open="pilotPlotsOpen"
      :autopilot-open="pilotAutopilotOpen"
      :nav-open="pilotNavOpen"
      :radio-open="pilotRadioOpen"
      :airport-open="stageHas('airport')"
      :controls-open="stageHas('controls')"
      :joystick-open="stageHas('joystick')"
      :classroom-open="stageHas('classroom')"
      :lessons-open="stageHas('lessons')"
      :airflow-open="stageHas('airflow')"
      :whiteboard-open="stageHas('whiteboard')"
      :classroom-status="classRoomComponentState ? 'Online' : 'Offline'"
      :attention="pilotAttention"
      :lesson-title="hudLessonTitle"
      :lesson-state="hudLessonState"
      @run-lesson="runHudLesson"
      @stop-lesson="stopHudLesson"
      @toggle-console="toggleConsolePanel"
      @toggle-plots="togglePlotsPanel"
      @toggle-airflow="toggleAirflowPanel"
      @toggle-whiteboard="toggleWhiteboardPanel"
      @toggle-autopilot="toggleAutopilotPanel"
      @toggle-nav="toggleNavPanel"
      @toggle-radio="toggleRadioPanel"
      @toggle-airport="toggleAirportPanel"
      @toggle-controls="toggleControlsDrawer"
      @toggle-joystick="toggleJoystickDrawer"
      @toggle-lessons="toggleLessonsPanel"
      @toggle-classroom="toggleClassroomDrawer"
      @open-console="focusConsolePanel"
    />
  </div>
</template>

<script setup lang="ts">
import {
  watch,
  ComputedRef,
  computed,
  ref,
  shallowRef,
  onMounted,
  onUnmounted,
  onBeforeMount,
  nextTick,
} from 'vue'
import Panel from './Panel.vue'
import type {
  CheckpointData,
  LessonAIRequest,
  LessonAIResponse,
  PilotAttention,
  PilotViewOptions,
} from '../ScriptContext'
import ButtonSwitch from './ButtonSwitch.vue'
import wButton from './wButton.vue'
import ClassroomSurface from './ClassroomSurface.vue'
import FlightModelSurface from './FlightModelSurface.vue'
import ControlsSurface from './ControlsSurface.vue'
import JoystickSurface from './JoystickSurface.vue'
import LearningModulesSurface from './LearningModulesSurface.vue'
import SimDataDisplay from './DataDisplay.vue'
import MarkDown from './MarkDown.vue'
import SurfaceHost from './SurfaceHost.vue'
import SurfacePortal from './SurfacePortal.vue'
import MissionHUD from './MissionHUD.vue'
import { useLessonRun } from '../useLessonRun'
import AirportBody from './AirportBody.vue'
import AirportSurface from './AirportSurface.vue'
import { RemoteCallManager, RemoteCall, RemoteEvent } from '../RemoteCallManager'
import type { JoystickInput, JoystickSwitch } from './Joystick.vue'
import { applyJoystickChanges } from '../JoystickControls'
import { trackSimulationValues } from '../SimulationValues'
import {
  airportEnumValue,
  airportStatus,
  activeRunwayEndName,
  invalidateAirportLayout,
  runwayEnumValue,
  snapshotAirport,
  type ApproachCourseRequest,
  type ApproachGlideslopeRequest,
  type ApproachRepositionRequest,
} from '../AirportState'
import Whiteboard from './Whiteboard.vue'
import { pb } from '../Pocketbase/pocketbase'
import {
  ensureFreshSession,
  licenceBaseUrl,
  licenceResolved,
  probeLicence,
  type LicenceState,
} from '../Pocketbase/licence'

import {
  initializeModule,
  fetchSimData,
  SimulationProperties,
  AutopilotProperties,
  getFlightModelParameters,
  get_Parameters_graphics,
  get_Parameters_World,
  getAutopilotProperties,
  ExtendedMainModule,
  LayoutTypes,
} from '../wasm/siminterface.ts'

import type { ScriptStatus } from './Editor.vue'
import { c172, MainModule } from '../../src/wasm/generated/flightsimulator_exec'
import OpenLayersMap from './OpenLayersMap.vue'
import Airflow from './Airflow.vue'
import CockpitControls from './CockpitControls.vue'
import CockpitKeyboardCommands from './CockpitKeyboardCommands.vue'
import ResizableSimLayout from './ResizableSimLayout.vue'
import type {
  ActiveFlightModelSimProps,
  AskQuestionOptions,
  QuestionResult,
  WaitForUserOptions,
} from '../ScriptContext.ts'

const renderSignal = ref(0)
const canvasContainerRef = ref<HTMLElement | null>(null)
const focusCockpitCanvas = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  if (
    event.target.closest(
      'button, input, select, textarea, a, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="slider"]',
    )
  ) {
    return
  }
  canvasContainerRef.value?.querySelector('canvas')?.focus({ preventScroll: true })
}
let canvasResizeObserver: ResizeObserver | null = null
let canvasResizeFrame: number | null = null
let canvasResizeRetryFrame: number | null = null
let observedCanvasWidth = 0
let observedCanvasHeight = 0

// The engine registers itself for browser `resize` events and its callback
// issues GL calls (graphics::reshape → MotionCues::reshape → glViewport).
// `Module.ctx` (the active WebGL context) only exists once the module has
// created and made its context current. Delivering the synthetic event before
// that — startup or after the window was torn down — makes `glViewport` read
// from an undefined context, so wait for the context instead.
const hasCanvasContext = () =>
  Boolean((FlightSimModule as (ExtendedMainModule & { ctx?: unknown }) | undefined)?.ctx)

// Emscripten registers its own resize handler a moment before it creates the
// WebGL context. A native resize in that gap would reach the engine with no
// context, so swallow resize events in the capture phase until the context
// exists. The guard runs before the engine's bubble-phase listener.
const suppressResizeWithoutCanvasContext = (event: Event) => {
  if (!hasCanvasContext()) event.stopImmediatePropagation()
}

const dispatchCanvasResize = (attempts = 0) => {
  if (!hasCanvasContext()) {
    if (FlightSimModule && attempts < 120) {
      canvasResizeRetryFrame = requestAnimationFrame(() => {
        canvasResizeRetryFrame = null
        dispatchCanvasResize(attempts + 1)
      })
    }
    return
  }
  window.dispatchEvent(new Event('resize'))
}

const observeCanvasContainer = () => {
  canvasResizeObserver?.disconnect()
  const container = canvasContainerRef.value
  if (!container) return

  canvasResizeObserver = new ResizeObserver(([entry]) => {
    const width = Math.round(entry.contentRect.width)
    const height = Math.round(entry.contentRect.height)
    if (!width || !height || (width === observedCanvasWidth && height === observedCanvasHeight))
      return

    observedCanvasWidth = width
    observedCanvasHeight = height
    if (canvasResizeFrame !== null) cancelAnimationFrame(canvasResizeFrame)
    canvasResizeFrame = requestAnimationFrame(() => {
      canvasResizeFrame = null
      // Emscripten owns the canvas drawing-buffer dimensions. Trigger its existing
      // browser-resize path after the containing panel has reached its new size.
      dispatchCanvasResize()
    })
  })
  canvasResizeObserver.observe(container)
}

// Define a decorator function
function broadcast(call: RemoteCall | RemoteEvent) {
  if (classroomComponentRef.value) {
    classroomComponentRef.value.sendApiCall(JSON.stringify(call))
  }
}

const handleWhiteboardHistory = (obj: { serialized: string }) => {
  classroomComponentRef.value?.sendWhiteboardState(obj.serialized)
}

const handleInstructorCommand = (command: ClassroomCommand) => {
  if (!FlightSimModule) return
  switch (command) {
    case 'pause':
      FlightSimModule.simulation.set_simulation_pause(true)
      break
    case 'resume':
      FlightSimModule.simulation.set_simulation_pause(false)
      break
    case 'reset':
      FlightSimModule.simulation.reset_simulation()
      dataDisplayRef.value?.reset()
      break
    case 'layout-instructor':
      simFunctions.setLayout(LayoutTypes.INSTRUCTOR)
      break
    case 'layout-pilot':
      simFunctions.setLayout(LayoutTypes.PILOT)
      break
    case 'clear-whiteboard':
      whiteBoardComponentRef.value?.UpdateState('[]')
      break
  }
}

// How long to wait for the wasm licence callback before reporting the check as
// failed. The endpoint is local, so a request that never answers is a real
// problem (blocked by CORS or an extension) rather than a slow server.
const LICENCE_CHECK_TIMEOUT_MS = 15000
// One failed check used to leave the simulator on "Trial" for the rest of the
// session, so an unanswered check is retried before the failure is final.
const LICENCE_RETRY_DELAYS_MS = [2000, 6000, 15000]
// The two account surfaces and the startup check can ask for the same check
// within a second of each other; repeating it only doubles the requests.
const LICENCE_DUPLICATE_WINDOW_MS = 5000
let licenceWatchdog: ReturnType<typeof setTimeout> | null = null
let licenceRetryTimer: ReturnType<typeof setTimeout> | null = null
let licenceRetries = 0
let licenceRetryPending = false
// True once the wasm client accepted a URL/token pair, i.e. when its "invalid"
// pushes describe this account rather than an unprimed client.
let licenceRequestAccepted = false
// The last request handed to the client, used to drop duplicates.
let licenceLastRequest = { url: '', token: '', at: 0 }

const clearLicenceWatchdog = () => {
  if (licenceWatchdog === null) return
  clearTimeout(licenceWatchdog)
  licenceWatchdog = null
}

const clearLicenceRetry = () => {
  licenceRetryPending = false
  if (licenceRetryTimer === null) return
  clearTimeout(licenceRetryTimer)
  licenceRetryTimer = null
}

const licenceRetriesExhausted = () => licenceRetries >= LICENCE_RETRY_DELAYS_MS.length

/**
 * Retry a check that could not be completed.
 *
 * The client caches the last credentials it accepted, so re-issuing with the
 * current token also replaces a token that went stale after a refresh.
 */
const scheduleLicenceRetry = () => {
  if (licenceRetriesExhausted()) return
  const delay = LICENCE_RETRY_DELAYS_MS[licenceRetries++]
  clearLicenceRetry()
  licenceRetryPending = true
  licenceRetryTimer = setTimeout(() => {
    licenceRetryTimer = null
    licenceRetryPending = false
    if (!pb.authStore.isValid || !pb.authStore.token) return
    requestLicenceCheck(pb.baseURL, pb.authStore.token)
  }, delay)
}

const setLicenceState = (state: LicenceState, detail = '') => {
  licenceState.value = state
  licenceDetail.value = detail
  if (licenceResolved(state)) clearLicenceWatchdog()
}

/**
 * Drop the credentials cached by the wasm client.
 *
 * The client has no setter, so the only way to clear them is to hand it a known
 * URL with an empty token: it overwrites the cached pair with an unusable one.
 * The server rejects that request, which is the point.
 */
const clearLicenceToken = () => {
  licenceRequestAccepted = false
  licenceLastRequest = { url: '', token: '', at: 0 }
  FlightSimModule?.check_licence(pb.baseURL, '')
}

/**
 * Ask the wasm client to check the licence for `token`.
 *
 * `check_licence` returns false when the client refuses the base URL. That used
 * to fall through to a "Trial" badge indistinguishable from a server-verified
 * answer, so the URL is normalised first and a refusal is reported as a failure.
 */
const requestLicenceCheck = (url: string, token: string): boolean => {
  if (!FlightSimModule) {
    setLicenceState('unreachable', 'The simulator has not finished loading.')
    return false
  }

  // The client compares its argument to a fixed list, so give it the spelling it
  // knows instead of letting it refuse the check silently.
  const base = licenceBaseUrl(url)
  if (!base) {
    licenceRequestAccepted = false
    console.error(
      `[licence] "${url}" is not one of the licence servers the simulator client was built with`,
    )
    setLicenceState(
      'unreachable',
      `The simulator client does not accept ${url} as a licence server.`,
    )
    return false
  }
  if (!token) {
    setLicenceState('signed-out', 'Sign in to check the licence.')
    return false
  }

  const now = Date.now()
  if (
    licenceLastRequest.url === base &&
    licenceLastRequest.token === token &&
    now - licenceLastRequest.at < LICENCE_DUPLICATE_WINDOW_MS
  ) {
    return true
  }
  licenceLastRequest = { url: base, token, at: now }

  setLicenceState('checking')
  clearLicenceWatchdog()
  licenceWatchdog = setTimeout(() => {
    licenceWatchdog = null
    if (licenceState.value !== 'checking') return
    scheduleLicenceRetry()
    setLicenceState('unreachable', `No answer from ${base} within 15 seconds.`)
  }, LICENCE_CHECK_TIMEOUT_MS)

  const sent = FlightSimModule.check_licence(base, token)
  // Without an accepted request the client keeps reporting its empty-token
  // "trial" state every couple of minutes, which is not an answer about this
  // account. Remember that so those pushes cannot turn a failed check into a
  // believable "Trial mode".
  licenceRequestAccepted = sent
  if (!sent) {
    console.error(`[licence] the simulator client refused the check for "${base}"`)
    setLicenceState('unreachable', `The simulator client refused the licence check for ${base}.`)
    return false
  }
  return true
}

/**
 * Explain a "no licence" push from C++.
 *
 * The client only reports valid/invalid, so an invalid result may mean the
 * account really has no licence, the session was rejected, or the request never
 * completed. Asking the endpoint gives the user a state they can act on.
 */
const explainLicenceFailure = async () => {
  const answer = await probeLicence(pb.baseURL, pb.authStore.token)
  if (licenceState.value === 'signed-out' || licenceState.value === 'session-expired') return
  if (answer === 'valid') {
    // The server confirms the licence, so the client either never sent the
    // request or did not accept the answer. Retry before reporting a failure.
    console.error(
      '[licence] the server confirmed a valid licence, but the simulator client did not accept it',
    )
    scheduleLicenceRetry()
    setLicenceState(
      'unreachable',
      `The simulator client did not accept the licence answer from ${pb.baseURL}. A cached copy of that URL in the browser can cause this: reload with "Empty cache and hard reload".`,
    )
    return
  }
  if (answer === 'expired') {
    pb.authStore.clear()
    isAccountAuthenticated.value = false
    accountName.value = ''
    setLicenceState('session-expired', 'Your session expired, so the licence cannot be checked.')
    return
  }
  if (answer === 'trial') {
    licenceRetries = 0
    setLicenceState('trial', 'No active licence for this account.')
    return
  }
  if (answer === 'wrong-server') {
    // Retrying cannot fix a wrong host, so report it at once instead of burning
    // the retry budget on a port that will keep answering with a web page.
    console.error(
      `[licence] ${pb.baseURL} answered with a web page instead of PocketBase: another service is using that port`,
    )
    setLicenceState(
      'unreachable',
      `${pb.baseURL} answered with a web page instead of PocketBase, so another service is using that port.`,
    )
    return
  }
  scheduleLicenceRetry()
  setLicenceState('unreachable', `The licence server at ${pb.baseURL} could not be reached.`)
}

/**
 * Resolve the licence once at startup instead of waiting for the account panel to
 * mount. In the pilot layout no account UI exists until the classroom drawer is
 * opened, which previously left the cockpit status stuck on "Trial".
 *
 * The stored session is refreshed first: `authStore.isValid` only checks the
 * token's local expiry, so a token the server already rejects would fail every
 * licence check while the app kept claiming the user was signed in.
 */
const resolveLicence = async () => {
  const session = await ensureFreshSession(pb)
  licenceRetries = 0
  clearLicenceRetry()
  if (session !== 'valid') {
    isAccountAuthenticated.value = false
    accountName.value = ''
    setLicenceState(
      session === 'expired' ? 'session-expired' : 'signed-out',
      session === 'expired'
        ? 'Your session expired, so the licence cannot be checked.'
        : 'Sign in to check the licence.',
    )
    if (session === 'expired') {
      // Drop the rejected token cached by the wasm client, otherwise its periodic
      // check keeps re-sending credentials the server has already refused.
      clearLicenceToken()
      simFunctions.notifyUser('Session expired', 'Sign in again to use your licence.', 10000)
    }
    return
  }

  isAccountAuthenticated.value = true
  accountName.value = String(pb.authStore.record?.name || '')
  requestLicenceCheck(pb.baseURL, pb.authStore.token)
}

const handleClassroomAnnouncement = (message: string) => {
  if (message) simFunctions.notifyUser('Instructor', message, 8000)
}

const handleClassroomLogin = (url: string, authToken: string, name: string) => {
  isAccountAuthenticated.value = true
  accountName.value = name
  // The panel can hand over the token it captured before the startup refresh, so
  // prefer the current one. The duplicate that the second account surface causes
  // is then dropped by requestLicenceCheck instead of replacing the client's
  // cached token with an older one.
  requestLicenceCheck(url, pb.authStore.token || authToken)
}

const handleClassroomLogout = () => {
  isAccountAuthenticated.value = false
  accountName.value = ''
  classRoomComponentState.value = false
  licenceRetries = 0
  clearLicenceRetry()
  setLicenceState('signed-out', 'Sign in to check the licence.')
  clearLicenceToken()
}

const handleClassroomApiData = (receivedApiCall: PeerApiData) => {
  manager?.handleIncomingMessage(receivedApiCall?.api)
}

const handleClassroomApiScript = (receivedScript: PeerScriptData) => {
  editorComponentRef.value?.executeExternalCode(receivedScript.tite, receivedScript.script)
}

const handleClassroomWhiteboard = (receivedData: PeerWhiteBoardata) => {
  whiteBoardComponentRef.value?.UpdateState(receivedData.wb)
}

const handleClassroomExerciseStart = (exercise: ClassroomExerciseAssignment) => {
  editorComponentRef.value?.executeExternalCode(
    exercise.name,
    exercise.source,
    exercise.id,
    exercise.lessonId,
  )
}

const toggleFullscreen = async () => {
  if (!document.fullscreenElement) {
    await fullscreenContainer.value?.requestFullscreen()
    dispatchCanvasResize()
  } else {
    await document.exitFullscreen()
  }
}

const onFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement
}

const simulationStatus = computed(() => {
  renderSignal.value // depend on render signal to update when sim data is fetched
  if (!FlightSimModule) return 'Loading'
  if (FlightSimModule.simulation.simulation_pause) return 'Paused'
  if (FlightSimModule.flightModel.damaged) return 'Structural Damage'
  if (FlightSimModule.simulation.simulation_speed === 1) {
    if (!licenceChecked.value) return 'Checking'
    return licenceState.value === 'valid' ? 'Normal' : 'Trial'
  }
  return `${FlightSimModule.simulation.simulation_speed}x`
})

const autopilotEngaged = computed(() => {
  renderSignal.value // WASM readings are not reactive; refresh with the UI tick.
  return Boolean(FlightSimModule?.flightModel.autopilot_master_switch)
})

// These functions will be mirrored to the clients
// They need to be inside an object to have a path.
const simFunctions = {
  notifyUser: async function (
    title: string,
    message?: string,
    time: number = 0,
    options?: { append?: boolean; replace?: boolean; hud?: boolean },
  ) {
    await markdownRef.value?.write(title, message, time, options)
  },
  waitForUser: async function (options: WaitForUserOptions) {
    await markdownRef.value?.waitForUser(options)
  },
  askQuestion: async function (options: AskQuestionOptions): Promise<QuestionResult> {
    if (!markdownRef.value) {
      return {
        questionId: options.id,
        type: options.type,
        answer: '',
        attempts: 0,
        elapsedMs: 0,
        cancelled: true,
      }
    }
    return markdownRef.value.askQuestion(options)
  },
  cancelPromptInteractions: function () {
    markdownRef.value?.cancelPromptInteractions()
  },

  // Logic to reset components, triggered with simulation module is reset
  resetComponents: function () {
    // Called when user invoke reset from a button, still can't tell if keyboard is pressed.
    editorComponentRef.value?.reset()
    classroomComponentRef.value?.reset()
    simFunctions.resetPanels()
  },
  resetPanels: function () {
    dataDisplayRef.value?.reset()
    markdownRef.value?.reset()
    openLayersMapRef.value?.reset()
    isVisuals.value = false
    isMapOpen.value = false
    maximizedPanelId.value = null
    openStage.value = []
    pilotConsoleOpen.value = true
    pilotPlotsOpen.value = true
    pilotAutopilotOpen.value = true
    pilotNavOpen.value = true
    pilotRadioOpen.value = true
    instructorClosedPanels.value = []
    clearPilotAttention()
    promptAttention.value = false
    if (promptAttentionTimer !== null) {
      clearTimeout(promptAttentionTimer)
      promptAttentionTimer = null
    }
    resizableLayoutRef.value?.reset(layout.value)
    window.dispatchEvent(new Event('sim:reset-panel-tabs'))
  },
  setDataView: function (item: SimulationProperties, state: boolean) {
    dataDisplayRef.value?.setDataView(item, state)
  },
  setPlotView: function (item: SimulationProperties | SimulationProperties[], state: boolean) {
    dataDisplayRef.value?.setPlotView(item, state)
  },
  replacePlot: function (plotId: string, sourceIds: string[]) {
    dataDisplayRef.value?.replacePlot(plotId, sourceIds)
  },
  removePlot: function (plotId: string) {
    dataDisplayRef.value?.removePlot(plotId)
  },
  setPilotView: function (view: PilotViewOptions) {
    applyPilotView(view)
  },
  setLayout: function (mode: typeof layout.value) {
    maximizedPanelId.value = null
    openStage.value = []
    const nextLayout = Object.values(LayoutTypes).includes(mode) ? mode : LayoutTypes.PILOT
    layout.value = nextLayout
    localStorage.setItem(LAYOUT_STORAGE_KEY, nextLayout)

    // delay a resize event to allow components to adjust
    // This is needed resize event is not dispatched when component size change but the window size stay the same
    // So the openGL context will not resize.
    // The delay is to ensure the DOM has updated before the resize event is dispatched
    clearTimeout(layoutResizeTimer)
    layoutResizeTimer = setTimeout(() => {
      dispatchCanvasResize()
    }, 20)
  },
  setVisuals: function (state: boolean) {
    isVisuals.value = state
  },
  setTheme: function (dark: boolean) {
    isDarkMode.value = dark
    applyTheme(dark)
  },
  setMap: async function (state: boolean) {
    if (state) {
      // The 2D map shares the map component with the 3D world. Mount it for the
      // navigation overlay alone when the 3D world is off.
      const needsMount = !openLayersMapRef.value
      isMapOpen.value = true
      if (needsMount) await nextTick()
    } else {
      isMapOpen.value = false
    }
    openLayersMapRef.value?.setMap(state)
  },
  setTab: function (panelId: string, tabName: string) {
    if (isPilotMode.value) {
      if (panelId === 'realtime' && tabName === 'Airflow') {
        openStagePanel('airflow')
        return
      }
      if (panelId === 'realtime' && tabName === 'Flight-Data') {
        closeStagePanel('airflow')
        return
      }
      if (panelId === 'prompt' && tabName === 'whiteboard') {
        openStagePanel('whiteboard')
        return
      }
      if (panelId === 'prompt' && tabName === 'Console') {
        closeStagePanel('whiteboard')
        return
      }
      if (
        (panelId === 'flight-model' || panelId === 'flightmodel') &&
        (tabName === 'Controls' || tabName === 'Joystick' || tabName === 'Airport')
      ) {
        openStagePanel(tabName.toLowerCase() as StagePanel)
        return
      }
    }
    window.dispatchEvent(new CustomEvent('sim:set-panel-tab', { detail: { panelId, tabName } }))
  },
}

let GLFWModule: MainModule
let FlightSimModule: ExtendedMainModule
const activeAircraftType = computed(() => {
  flightModelProps.value // Model metadata changes on switch/reset, not on each UI tick.
  if (!FlightSimModule) return 'UNKNOWN'

  const activeModel = FlightSimModule.simulation.flight_model
  const modelName = Object.entries(FlightSimModule.GRAPHICSEFlightModel).find(
    ([, enumValue]) => enumValue === activeModel,
  )?.[0]

  return modelName || `UNKNOWN (${activeModel})`
})
let sim_module_loaded = ref(false)
const loadingStatus = ref('Preparing download')
const loadingProgress = ref<number | null>(null)
const loadingDownloadedBytes = ref<number | null>(null)
const loadingTotalBytes = ref<number | null>(null)
let maximumRunDependencies = 0

const formatMegabytes = (bytes: number) => {
  const megabytes = bytes / (1024 * 1024)
  return megabytes.toFixed(megabytes >= 10 ? 1 : 2)
}

const openEnumPicker = (event: MouseEvent) => {
  if (event.target instanceof HTMLSelectElement) return
  const select = (event.currentTarget as HTMLElement).querySelector('select')
  if (!select) return

  const picker = select as HTMLSelectElement & { showPicker?: () => void }
  event.preventDefault()
  try {
    if (picker.showPicker) picker.showPicker()
    else picker.click()
  } catch {
    picker.focus()
  }
}

const updateLoadingStatus = (status: string) => {
  const progressMatch = status.match(/\((\d+)\/(\d+)\)/)
  if (progressMatch) {
    const loaded = Number(progressMatch[1])
    const total = Number(progressMatch[2])
    loadingProgress.value =
      total > 0 ? Math.min(100, Math.max(0, Math.round((loaded / total) * 100))) : null
    loadingDownloadedBytes.value = loaded
    // Servers can compress .data, so Content-Length may be smaller than the
    // decompressed bytes read from the stream. Keep the byte display honest.
    loadingTotalBytes.value = total > 0 && loaded <= total ? total : null
    loadingStatus.value = 'Downloading assets'
    return
  }

  if (status.startsWith('Downloading data')) {
    loadingStatus.value = 'Downloading assets'
  } else if (status === 'Running...') {
    loadingStatus.value = 'Starting'
    loadingProgress.value = null
  } else if (status) {
    loadingStatus.value = status
  }
}

const monitorLoadingDependencies = (remaining: number) => {
  maximumRunDependencies = Math.max(maximumRunDependencies, remaining)
  if (remaining <= 0) {
    loadingStatus.value = 'Starting simulator'
    loadingProgress.value = null
    return
  }

  // Dependency counts describe runtime preparation, not downloaded bytes.
  if (loadingProgress.value === null && maximumRunDependencies > 0) {
    const prepared = maximumRunDependencies - remaining
    loadingStatus.value = `Preparing assets ${prepared}/${maximumRunDependencies}`
  }
}

// The licence state is pushed from C++ (onLicenceState) and set by the session
// checks below. Until an answer arrives the state is unknown, so the UI must not
// claim "Trial".
const licenceState = ref<LicenceState>('unknown')
// Why the licence state is what it is. The cockpit header can only say "Normal"
// or "Trial" (classroom peers read that string), so the reason lives here.
const licenceDetail = ref('')
const licenceChecked = computed(() => licenceResolved(licenceState.value))

// The cockpit header can only say "Normal" or "Trial" (the classroom peers read
// that string), so the reason a check failed is announced in the console panel
// as well. A retry is still pending after most failures, so only a final one is
// announced.
watch(licenceState, (state) => {
  if (state === 'unreachable' && !licenceRetryPending) {
    simFunctions.notifyUser(
      'Licence check failed',
      licenceDetail.value || 'The simulator could not verify your licence.',
      10000,
    )
  } else if (state === 'trial') {
    simFunctions.notifyUser(
      'Trial mode',
      licenceDetail.value || 'No active licence for this account.',
      10000,
    )
  }
})
let classRoomComponentState = ref(false)
let classRoomId = ref('')
const classroomHandAttention = ref(false)
const isAccountAuthenticated = ref(pb.authStore.isValid)
let accountName = ref(String(pb.authStore.record?.name || ''))
let scriptComponentStatus = ref<ScriptStatus>('IDLE')
const update_interval_ms = 200
const isFullscreen = ref(false)
const fullscreenContainer = ref<HTMLElement | null>(null)
const resizableLayoutRef = ref<InstanceType<typeof ResizableSimLayout> | null>(null)
const isDarkMode = ref(true)
const isVisuals = ref(false)
// The 2D navigation map lives in the same component as the 3D world but is an
// independent overlay: it can stay open while the 3D world is hidden.
const isMapOpen = ref(false)
const LAYOUT_STORAGE_KEY = 'sim-workspace-layout'
const savedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY)
const initialLayout = Object.values(LayoutTypes).includes(savedLayout as LayoutTypes)
  ? (savedLayout as LayoutTypes)
  : LayoutTypes.PILOT
const layout = ref<LayoutTypes>(initialLayout)
const isPilotMode = computed(() => layout.value !== LayoutTypes.INSTRUCTOR)
const maximizedPanelId = ref<string | null>(null)

// The Pilot stage is a fixed two-slot split beside the cockpit. Every overlay
// panel shares the same geometry; opening a third evicts the oldest.
type StagePanel =
  | 'controls'
  | 'joystick'
  | 'airport'
  | 'classroom'
  | 'lessons'
  | 'airflow'
  | 'whiteboard'
const STAGE_CAPACITY = 2
// A signed-out pilot session starts with the classroom drawer open, so the
// account controls (create account / sign in) are visible without hunting for
// the HUD. The simulator itself still loads normally and remains usable as a
// guest.
const openStage = ref<StagePanel[]>(pb.authStore.isValid ? [] : ['classroom'])
const stageHas = (panel: StagePanel) => openStage.value.includes(panel)
const openStagePanel = (panel: StagePanel) => {
  if (stageHas(panel)) return
  if (openStage.value.length >= STAGE_CAPACITY) openStage.value.shift()
  openStage.value.push(panel)
}
const closeStagePanel = (panel: StagePanel) => {
  const index = openStage.value.indexOf(panel)
  if (index >= 0) openStage.value.splice(index, 1)
}
const toggleStagePanel = (panel: StagePanel) => {
  if (!isPilotMode.value) return
  if (stageHas(panel)) closeStagePanel(panel)
  else openStagePanel(panel)
}
const pilotConsoleOpen = ref(true)
const pilotPlotsOpen = ref(true)
const pilotAutopilotOpen = ref(true)
const pilotNavOpen = ref(true)
const pilotRadioOpen = ref(true)
// Layout panels closed with their × button. Only the instructor layout uses
// this list; the pilot layout toggles autopilot/console/plots through the
// MissionHUD flags above, and each layout keeps its own close state.
const instructorClosedPanels = ref<string[]>([])
const instructorPanelLabels: Record<string, string> = {
  autopilot: 'Autopilot',
  nav: 'Navigation',
  radio: 'Radio',
  prompt: 'Console',
  realtime: 'Flight data',
  simulation: 'Simulation',
  flightmodel: 'Flight model',
  classroom: 'Classroom',
  learningmodules: 'Lessons',
}
const reopenInstructorPanel = (panelId: string) => {
  instructorClosedPanels.value = instructorClosedPanels.value.filter((id) => id !== panelId)
}
const reopenAllInstructorPanels = () => {
  instructorClosedPanels.value = []
}
const canonicalPanelId = (panelId: string) =>
  panelId === 'flight-model'
    ? 'flightmodel'
    : panelId === 'learning-modules'
      ? 'learningmodules'
      : panelId
// The × button on every closable layout panel funnels through here. The cockpit
// is deliberately not closable. Closing collapses the pane; the surface stays
// mounted, so reopening never loses panel state.
const closePanel = (panelId: string) => {
  panelId = canonicalPanelId(panelId)
  if (panelId === 'cockpit') return
  if (maximizedPanelId.value === panelId) maximizedPanelId.value = null
  if (isPilotMode.value) {
    if (panelId === 'autopilot') pilotAutopilotOpen.value = false
    else if (panelId === 'nav') pilotNavOpen.value = false
    else if (panelId === 'radio') pilotRadioOpen.value = false
    else if (panelId === 'prompt') pilotConsoleOpen.value = false
    else if (panelId === 'realtime') pilotPlotsOpen.value = false
    return
  }
  if (!instructorClosedPanels.value.includes(panelId)) {
    instructorClosedPanels.value.push(panelId)
  }
}
// Classroom and lessons are stage drawers in the pilot layout and layout
// panels in the instructor layout; close them through the matching mechanism.
const closeSurfacePanel = (surface: 'classroom' | 'lessons') => {
  if (isPilotMode.value) closeStagePanel(surface)
  else closePanel(surface === 'lessons' ? 'learningmodules' : 'classroom')
}
const pilotAttention = ref<PilotAttention | null>(null)
const pilotAttentionPulse = ref(false)
let pilotAttentionTimer: number | null = null
const latestPrompt = ref<{ title: string; text: string }>({ title: '', text: '' })
const promptAttention = ref(false)
let promptAttentionTimer: number | null = null

const handleLatestPrompt = (prompt: { title: string; text: string }) => {
  latestPrompt.value = prompt
}

const clearPilotAttention = () => {
  pilotAttention.value = null
  pilotAttentionPulse.value = false
  if (pilotAttentionTimer !== null) {
    clearTimeout(pilotAttentionTimer)
    pilotAttentionTimer = null
  }
}

const setPilotAttention = (target: PilotAttention | null) => {
  if (!target) {
    clearPilotAttention()
    return
  }
  if (target === 'console') pilotConsoleOpen.value = true
  if (target === 'plots') pilotPlotsOpen.value = true
  maximizedPanelId.value = null
  pilotAttention.value = target
  pilotAttentionPulse.value = false
  if (pilotAttentionTimer !== null) clearTimeout(pilotAttentionTimer)
  void nextTick(() => {
    pilotAttentionPulse.value = true
    pilotAttentionTimer = window.setTimeout(() => {
      pilotAttentionPulse.value = false
      pilotAttentionTimer = null
    }, 1400)
  })
}

const focusConsolePanel = () => {
  pilotConsoleOpen.value = true
  if (maximizedPanelId.value && maximizedPanelId.value !== 'prompt') {
    maximizedPanelId.value = null
  }
  simFunctions.setTab('prompt', 'Console')
  if (promptAttentionTimer !== null) clearTimeout(promptAttentionTimer)
  promptAttention.value = true
  promptAttentionTimer = window.setTimeout(() => {
    promptAttention.value = false
    promptAttentionTimer = null
  }, 1400)
  void nextTick(() => markdownRef.value?.showLatest())
}

const toggleConsolePanel = () => {
  if (userActionPending.value) {
    focusConsolePanel()
    return
  }
  if (pilotConsoleOpen.value) {
    pilotConsoleOpen.value = false
    if (maximizedPanelId.value === 'prompt') maximizedPanelId.value = null
    return
  }
  focusConsolePanel()
}

const togglePlotsPanel = () => {
  pilotPlotsOpen.value = !pilotPlotsOpen.value
  if (!pilotPlotsOpen.value && maximizedPanelId.value === 'realtime') {
    maximizedPanelId.value = null
  }
}

const toggleAutopilotPanel = () => {
  pilotAutopilotOpen.value = !pilotAutopilotOpen.value
  if (!pilotAutopilotOpen.value && maximizedPanelId.value === 'autopilot') {
    maximizedPanelId.value = null
  }
}

const toggleNavPanel = () => {
  pilotNavOpen.value = !pilotNavOpen.value
  if (!pilotNavOpen.value && maximizedPanelId.value === 'nav') {
    maximizedPanelId.value = null
  }
}

const toggleRadioPanel = () => {
  pilotRadioOpen.value = !pilotRadioOpen.value
  if (!pilotRadioOpen.value && maximizedPanelId.value === 'radio') {
    maximizedPanelId.value = null
  }
}

const toggleAirportPanel = () => toggleStagePanel('airport')
const toggleAirflowPanel = () => toggleStagePanel('airflow')
const toggleWhiteboardPanel = () => toggleStagePanel('whiteboard')
const toggleControlsDrawer = () => toggleStagePanel('controls')
const toggleJoystickDrawer = () => toggleStagePanel('joystick')
const toggleClassroomDrawer = () => toggleStagePanel('classroom')
const toggleLessonsPanel = () => toggleStagePanel('lessons')

const applyPilotView = (view: PilotViewOptions) => {
  if (view.console !== undefined) {
    pilotConsoleOpen.value = view.console
    if (!view.console && maximizedPanelId.value === 'prompt') maximizedPanelId.value = null
  }
  if (view.plots !== undefined) {
    pilotPlotsOpen.value = view.plots
    if (!view.plots && maximizedPanelId.value === 'realtime') maximizedPanelId.value = null
  }
  if (view.autopilot !== undefined) {
    pilotAutopilotOpen.value = view.autopilot
    if (!view.autopilot && maximizedPanelId.value === 'autopilot') maximizedPanelId.value = null
  }
  if (view.nav !== undefined) {
    pilotNavOpen.value = view.nav
    if (!view.nav && maximizedPanelId.value === 'nav') maximizedPanelId.value = null
  }
  if (view.radio !== undefined) {
    pilotRadioOpen.value = view.radio
    if (!view.radio && maximizedPanelId.value === 'radio') maximizedPanelId.value = null
  }
  // Every overlay panel is a peer in the two-slot stage. Explicit flags open or
  // close their panel; a third open evicts the oldest.
  const stageRequests = [
    ['controls', view.controls],
    ['joystick', view.joystick],
    ['lessons', view.lessons],
    ['airport', view.airport],
    ['classroom', view.classroom],
    ['airflow', view.airflow],
    ['whiteboard', view.whiteboard],
  ] as const
  for (const [panel, open] of stageRequests) {
    if (open === true) openStagePanel(panel)
    else if (open === false) closeStagePanel(panel)
  }
  if (view.attention !== undefined) setPilotAttention(view.attention)
  void nextTick(() => dispatchCanvasResize())
}

const togglePanelMaximize = (panelId: string) => {
  const canonicalId = canonicalPanelId(panelId)
  maximizedPanelId.value = maximizedPanelId.value === canonicalId ? null : canonicalId
}

watch(
  [pilotConsoleOpen, pilotPlotsOpen, pilotAutopilotOpen, pilotNavOpen, pilotRadioOpen],
  () => {
    void nextTick(() => dispatchCanvasResize())
  },
)

watch(
  () => openStage.value.join(','),
  () => void nextTick(() => dispatchCanvasResize()),
)

// Initialize theme from localStorage
const initializeTheme = () => {
  const savedTheme = localStorage.getItem('theme') || 'dark'
  isDarkMode.value = savedTheme === 'dark'
  applyTheme(isDarkMode.value)
}

const applyTheme = (dark: boolean) => {
  if (!dark) {
    document.documentElement.classList.add('light')
  } else {
    document.documentElement.classList.remove('light')
  }
  localStorage.setItem('theme', dark ? 'dark' : 'light')

  // notify anything that cares (charts, canvas, etc.)
  window.dispatchEvent(new Event('theme-change'))
}

const toggleTheme = () => {
  isDarkMode.value = !isDarkMode.value
  applyTheme(isDarkMode.value)
}

// Components refs
const classroomComponentRef = ref<InstanceType<typeof ClassroomSurface> | null>(null)
const requestLessonAI = (
  request: LessonAIRequest,
  runId: string,
  signal: AbortSignal,
): Promise<LessonAIResponse> =>
  classroomComponentRef.value?.requestLessonAI(request, runId, signal) ??
  Promise.resolve({ status: 'unavailable', reason: 'Classroom unavailable.' })
const editorComponentRef = ref<InstanceType<typeof LearningModulesSurface> | null>(null)
const dataDisplayRef = ref<InstanceType<typeof SimDataDisplay> | null>(null) // Use the SimDataDisplay component type
const markdownRef = ref<InstanceType<typeof MarkDown> | null>(null) // Use the MarkDown component type
const userActionPending = ref(false)
const openLayersMapRef = ref<InstanceType<typeof OpenLayersMap> | null>(null) // Use the OpenLayersMap component type
const whiteBoardComponentRef = ref<InstanceType<typeof Whiteboard> | null>(null)

const lessonUtilityFuncs = computed(() => ({
  plotView: simFunctions.setPlotView,
  dataView: simFunctions.setDataView,
  dataDisplayReset: () => dataDisplayRef.value?.reset(),
  notifyUser: simFunctions.notifyUser,
  waitForUser: simFunctions.waitForUser,
  askQuestion: simFunctions.askQuestion,
  cancelPromptInteractions: simFunctions.cancelPromptInteractions,
  setPilotView: simFunctions.setPilotView,
  setLayout: simFunctions.setLayout,
  checkPoint: (content: string, data?: CheckpointData) =>
    classroomComponentRef.value?.sendCheckPoint(content, data),
  requestAI: requestLessonAI,
  setVisuals: simFunctions.setVisuals,
  setMap: simFunctions.setMap,
  setTheme: simFunctions.setTheme,
  setTab: simFunctions.setTab,
  resetPanels: simFunctions.resetPanels,
}))

const handleLessonStart = () => {
  scriptComponentStatus.value = 'IN-PROGRESS'
  if (isPilotMode.value) {
    pilotConsoleOpen.value = true
    simFunctions.setTab('prompt', 'Console')
  }
}

const handleLessonReset = () => {
  scriptComponentStatus.value = 'IDLE'
}

const handleLessonError = (error: any) => {
  simFunctions.notifyUser('Editor Error', error, 5000)
  scriptComponentStatus.value = 'ERROR'
}

// The lower bar mirrors the lesson run state so the pilot can stop or replay a
// lesson without reopening the Lessons panel. State lives in the shared run
// store; the editor supplies the selected title for the next run.
const lessonRun = useLessonRun()
const hudLessonState = computed<'idle' | 'running' | 'completed' | 'stopped' | 'error'>(() => {
  const status = lessonRun.status.value
  return status === 'IDLE'
    ? 'idle'
    : (status.toLowerCase() as 'running' | 'completed' | 'stopped' | 'error')
})
const hudLessonTitle = computed(() => {
  const run = lessonRun.current.value
  if (lessonRun.status.value === 'RUNNING' && run) return run.title
  return editorComponentRef.value?.lessonTitle || run?.title || ''
})
const runHudLesson = () => {
  void editorComponentRef.value?.run()
}
const stopHudLesson = () => {
  editorComponentRef.value?.reset()
}

const cockpitPfdGroup = computed(() => {
  renderSignal.value
  const model = FlightSimModule.simulation
  return {
    master: {
      id: 'pfd',
      label: 'PFD',
      value: model.pfd_display,
      setValue: (state: boolean) => model.set_pfd_display(state),
    },
    children: [
      {
        id: 'pfd-alt',
        label: 'ALT',
        value: model.pfd_altimeter_visible,
        setValue: (state: boolean) => model.set_pfd_altimeter_visible(state),
      },
      {
        id: 'pfd-speed',
        label: 'SPD',
        value: model.pfd_speed_indicator_visible,
        setValue: (state: boolean) => model.set_pfd_speed_indicator_visible(state),
      },
      {
        id: 'pfd-vsi',
        label: 'VSI',
        value: model.pfd_vertical_speed_indicator_visible,
        setValue: (state: boolean) => model.set_pfd_vertical_speed_indicator_visible(state),
      },
      {
        id: 'pfd-heading',
        label: 'HDG',
        value: model.pfd_heading_indicator_visible,
        setValue: (state: boolean) => model.set_pfd_heading_indicator_visible(state),
      },
      {
        id: 'pfd-attitude',
        label: 'ATT',
        value: model.pfd_attitude_indicator_visible,
        setValue: (state: boolean) => model.set_pfd_attitude_indicator_visible(state),
      },
      {
        id: 'pfd-turn',
        label: 'TURN',
        value: model.pfd_turn_coordinator_visible,
        setValue: (state: boolean) => model.set_pfd_turn_coordinator_visible(state),
      },
      {
        id: 'pfd-horizon',
        label: 'HORIZ',
        value: model.pfd_horizon_visible,
        setValue: (state: boolean) => model.set_pfd_horizon_visible(state),
      },
      {
        id: 'pfd-fma',
        label: 'FMA',
        value: model.pfd_flight_mode_annunciator_visible,
        setValue: (state: boolean) => model.set_pfd_flight_mode_annunciator_visible(state),
      },
      {
        id: 'pfd-fd',
        label: 'FD',
        value: model.pfd_flight_director_visible,
        setValue: (state: boolean) => model.set_pfd_flight_director_visible(state),
      },
      {
        id: 'pfd-loc',
        label: 'LOC',
        value: model.pfd_ILS_visible,
        setValue: (state: boolean) => model.set_pfd_ILS_visible(state),
      },
    ],
  }
})

const cockpitNfdControl = computed(() => {
  renderSignal.value
  const model = FlightSimModule.simulation
  return {
    id: 'nfd',
    label: 'NFD',
    value: model.nfd_display,
    setValue: (state: boolean) => model.set_nfd_display(state),
  }
})

const cockpitSixGroup = computed(() => {
  renderSignal.value
  const model = FlightSimModule.simulation
  return {
    master: {
      id: 'six',
      label: 'SIX',
      value: model.six_instruments_display,
      setValue: (state: boolean) => model.set_six_instruments_display(state),
    },
    children: [
      {
        id: 'six-alt',
        label: 'ALT',
        value: model.analog_altimeter_visible,
        setValue: (state: boolean) => model.set_analog_altimeter_visible(state),
      },
      {
        id: 'six-speed',
        label: 'SPD',
        value: model.analog_speed_indicator_visible,
        setValue: (state: boolean) => model.set_analog_speed_indicator_visible(state),
      },
      {
        id: 'six-vsi',
        label: 'VSI',
        value: model.analog_vertical_speed_indicator_visible,
        setValue: (state: boolean) => model.set_analog_vertical_speed_indicator_visible(state),
      },
      {
        id: 'six-heading',
        label: 'HDG',
        value: model.analog_heading_indicator_visible,
        setValue: (state: boolean) => model.set_analog_heading_indicator_visible(state),
      },
      {
        id: 'six-attitude',
        label: 'ATT',
        value: model.analog_attitude_indicator_visible,
        setValue: (state: boolean) => model.set_analog_attitude_indicator_visible(state),
      },
      {
        id: 'six-turn',
        label: 'TURN',
        value: model.analog_turn_coordinator_visible,
        setValue: (state: boolean) => model.set_analog_turn_coordinator_visible(state),
      },
    ],
  }
})

const cockpitVisualsControl = computed(() => ({
  id: 'visual',
  label: '3D WORLD',
  value: isVisuals.value,
  setValue: (state: boolean) => simFunctions.setVisuals(state),
}))

const cockpitMapControl = computed(() => ({
  id: 'map',
  label: '2D MAP',
  value: isMapOpen.value,
  setValue: (state: boolean) => simFunctions.setMap(state),
}))

const cockpitAirportControl = computed(() => {
  renderSignal.value
  const model = FlightSimModule.simulation
  return {
    id: 'airport',
    label: 'AIRPORT',
    value: model.airport_visible,
    setValue: (state: boolean) => model.set_airport_visible(state),
  }
})

const cockpitAudioControl = computed(() => {
  renderSignal.value
  const model = FlightSimModule.simulation
  return {
    id: 'audio',
    label: 'AUDIO',
    value: model.audio,
    setValue: (state: boolean) => model.set_audio(state),
  }
})

const cockpitUtilityControls = computed(() => {
  renderSignal.value
  const model = FlightSimModule.simulation
  return [
    cockpitVisualsControl.value,
    cockpitAirportControl.value,
    cockpitMapControl.value,
    {
      id: 'motion',
      label: 'MOTION',
      value: model.motion_cues,
      setValue: (state: boolean) => model.set_motion_cues(state),
    },
    cockpitAudioControl.value,
  ]
})

const cockpitThemeControl = computed(() => ({
  id: 'dark-theme',
  label: 'DARK THEME',
  value: isDarkMode.value,
  setValue: (state: boolean) => {
    isDarkMode.value = state
    applyTheme(state)
  },
}))

const cockpitFullscreenControl = computed(() => ({
  id: 'fullscreen',
  label: 'FULLSCREEN',
  value: isFullscreen.value,
  setValue: () => void toggleFullscreen(),
}))

const cockpitLayoutControls = computed(() =>
  [
    { id: LayoutTypes.PILOT, label: 'PILOT' },
    { id: LayoutTypes.INSTRUCTOR, label: 'INSTRUCTOR' },
  ].map(({ id, label }) => ({
    id,
    label,
    value: layout.value === id,
    setValue: () => simFunctions.setLayout(id),
  })),
)

// Layout controls as computed
const layoutControls: ComputedRef<Record<string, SimulationProperties>> = computed(() => ({
  toggle_fullscreen: {
    id: 'fullscreen',
    type: 'void' as const,
    label: 'Fullscreen',
    setterFunc: () => toggleFullscreen(),
    group: 'simulation',
  },

  layout: {
    id: 'layout',
    type: 'enum',
    label: 'Layout',
    get inputValue() {
      return layout.value
    },
    group: 'simulation',
    enumValues: [
      { enumName: 'Instructor', enumValue: LayoutTypes.INSTRUCTOR },
      { enumName: 'Pilot', enumValue: LayoutTypes.PILOT },
    ],
    setterFunc: (val: string) => simFunctions.setLayout(val as LayoutTypes),
  },
  toggle_theme: {
    id: 'toggle_theme',
    type: 'boolean',
    label: 'Dark Theme',
    setterFunc: () => toggleTheme(),
    get inputValue() {
      return isDarkMode.value
    },
    group: 'simulation',
  },
  toggle_visuals: {
    id: 'toggle_visuals',
    type: 'boolean',
    label: 'Visuals',
    setterFunc: () => simFunctions.setVisuals(!isVisuals.value),
    get inputValue() {
      return isVisuals.value
    },
    group: 'simulation',
  },
  toggle_map: {
    id: 'toggle_map',
    type: 'boolean',
    label: 'Map',
    setterFunc: () => simFunctions.setMap(!isMapOpen.value),
    get inputValue() {
      return isMapOpen.value
    },
    group: 'simulation',
  },
}))

// Keep generated metadata out of deep reactivity. Its live getters subscribe to renderSignal.
const flightModelProps = shallowRef<ActiveFlightModelSimProps>({} as ActiveFlightModelSimProps)
const simulationProperties = shallowRef<Record<string, SimulationProperties>>({})
const simulationControlsProps = computed(() => ({
  ...simulationProperties.value,
  ...layoutControls.value,
}))
const allSimProps = computed(() => ({
  ...simulationControlsProps.value,
  ...flightModelProps.value,
}))
// WASM getters are not reactive; sample airflow state on the existing UI tick.
const airflowState = computed(() => {
  renderSignal.value
  const model = FlightSimModule?.flightModel
  return {
    liftCoefficient: model?.cl ?? 0,
    maxAngleOfAttack: model?.max_aoa_deg ?? 0,
    stalling: model?.stalling ?? false,
  }
})

// Airport and approach data come from the same generated bindings, so they are
// resampled on the UI tick as well.
const airportView = computed(() => {
  renderSignal.value
  if (!FlightSimModule) return null
  const module = FlightSimModule
  return snapshotAirport(
    module.simulation,
    activeRunwayEndName(module.GRAPHICSERunway, module.simulation.active_runway),
  )
})

const refreshAirportView = () => {
  renderSignal.value++
}

// The airport selector reuses the Controls `active_airport` enum, so both
// surfaces offer the same list and setters.
const airportControl = computed(() => simulationProperties.value.active_airport ?? null)

const selectAirport = (airport: number | string) => {
  const control = airportControl.value
  if (!control?.setterFunc) return
  control.setterFunc(airport)
  invalidateAirportLayout()
  refreshAirportView()
}

const setAirportWorldVisible = (visible: boolean) => {
  FlightSimModule?.simulation.set_airport_visible(visible)
  refreshAirportView()
}

// The panel mirrors the Controls airport group instead of hand-coding the flags,
// so a new airport layer needs no panel change.
const toggleAirportLayer = (layer: SimulationProperties) => {
  layer.setterFunc?.()
  refreshAirportView()
}

const selectAirportApproach = (runwayIndex: number, endIndex: number) => {
  const module = FlightSimModule
  const airport = airportView.value
  if (!module || !airport?.airportId) return

  const approach = airport.metadata?.approaches.find(
    (candidate) => candidate.runwayIndex === runwayIndex && candidate.endIndex === endIndex,
  )
  if (!approach) return

  const runway = runwayEnumValue(module.GRAPHICSERunway, airport.airportId, approach.endName)
  if (runway === null) return

  module.simulation.set_active_runway(runway)
  refreshAirportView()
}

/**
 * Repositions the aircraft onto an approach. The engine owns every calculation:
 * the panel only names the airport and runway end and passes the diagram's
 * distance and lateral offset, the two offset fields and the target speed.
 */
const repositionApproach = async (request: ApproachRepositionRequest) => {
  const module = FlightSimModule
  if (!module) return

  // The panel speaks ICAO idents and end designators; the engine's new
  // bindings take airport-qualified enums.
  const airport = airportEnumValue(module.GRAPHICSEAirport, request.airportId)
  const runway = runwayEnumValue(module.GRAPHICSERunway, request.airportId, request.runwayId)
  if (airport === null || runway === null) return

  const repositioned = await module.approachReposition(
    airport,
    runway,
    request.distanceNm,
    request.lateralOffsetNm,
    request.headingOffsetDeg,
    request.altitudeOffsetFt,
    request.targetSpeedKt,
  )
  refreshAirportView()
  return repositioned
}

// Approach overrides mutate the engine layout, so the cached metadata has to be
// dropped or the panel keeps showing the pre-edit course/glide slope.
const setApproachCourse = (request: ApproachCourseRequest) => {
  const module = FlightSimModule
  if (!module) return

  const runway = runwayEnumValue(module.GRAPHICSERunway, request.airportId, request.runwayId)
  if (runway === null) return

  if (module.simulation.set_airport_approach_heading(runway, request.courseTrueDeg)) {
    invalidateAirportLayout()
    refreshAirportView()
  }
}

const setApproachGlideslope = (request: ApproachGlideslopeRequest) => {
  const module = FlightSimModule
  if (!module) return

  const runway = runwayEnumValue(module.GRAPHICSERunway, request.airportId, request.runwayId)
  if (runway === null) return

  if (module.simulation.set_airport_approach_glideslope(runway, request.glideslopeDeg)) {
    invalidateAirportLayout()
    refreshAirportView()
  }
}

const simulationPanelControls = computed(() =>
  Object.values(simulationControlsProps.value)
    .filter((control) => control.group === 'simulation' && control.setterFunc)
    .sort(
      (a, b) =>
        Number(!['boolean', 'void'].includes(a.type)) -
        Number(!['boolean', 'void'].includes(b.type)),
    ),
)
const autopilotControls = computed<AutopilotProperties[]>(() => {
  const properties: Record<string, SimulationProperties> = flightModelProps.value
  if (!FlightSimModule) return []
  return getAutopilotProperties(FlightSimModule.flightModel)
    .map((control) => ({
      ...control,
      // Share the same live definitions as the flight-model panel and plots.
      stateCommand: properties[control.stateCommand.id],
      targetCommand: control.targetCommand ? properties[control.targetCommand.id] : undefined,
    }))
    .sort(
      (a: AutopilotProperties, b: AutopilotProperties) =>
        Number(a.targetCommand !== undefined) - Number(b.targetCommand !== undefined),
    )
})
const groupedSimProps = computed(() =>
  Object.values(allSimProps.value)
    .filter((control) => control.setterFunc !== undefined)
    .reduce((groups: Record<string, SimulationProperties[]>, control) => {
      ;(groups[control.group] ??= []).push(control)
      return groups
    }, {}),
)

const navigationControls = computed<SimulationProperties[]>(
  () => groupedSimProps.value.Navigation ?? [],
)
const radioControls = computed<SimulationProperties[]>(() => groupedSimProps.value.Radio ?? [])

const enumDisplayName = (control: SimulationProperties | undefined) => {
  if (!control) return undefined
  return control.enumValues?.find(
    (value) => String(value.enumValue) === String(control.inputValue),
  )?.enumName
}

const navigationStatus = computed(() => {
  renderSignal.value
  const mode = navigationControls.value.find((control) => control.id === 'fcu_mode')
  return mode ? (enumDisplayName(mode) ?? '—') : 'Unavailable'
})

const radioStatus = computed(() => {
  renderSignal.value
  const ils = radioControls.value.find((control) => control.id === 'radio_nav_ils_active')
  if (ils?.inputValue == null) return 'Unavailable'
  const frequency = Number(ils.inputValue)
  return Number.isFinite(frequency) ? (frequency / 100).toFixed(2) : '—'
})

const airportLayers = computed(() =>
  (groupedSimProps.value.airport ?? []).filter((layer) => layer.type === 'boolean'),
)

const computedJoystickInputs = computed(() => {
  renderSignal.value
  flightModelProps.value
  return {
    aileron: FlightSimModule.flightModel.aileron_position,
    elevator: FlightSimModule.flightModel.elevator_position,
    rudder: FlightSimModule.flightModel.rudder_position,
    throttle: FlightSimModule.flightModel.engine_throttle_position,
    reverseCommand: (
      FlightSimModule.flightModel as c172 & { engine_throttle_reverser_position?: number }
    ).engine_throttle_reverser_position,
    mixture: (FlightSimModule.flightModel as c172).engine_mixture_position,
    flaps: FlightSimModule.flightModel.flaps_selector_position,
    actualFlaps: FlightSimModule.flightModel.flaps_position,
    actualGear: FlightSimModule.flightModel.gear_position,
    gear: FlightSimModule.flightModel.landing_gear_selector_position,
    aileronTrim: FlightSimModule.flightModel.aileron_trim_position,
    elevatorTrim: FlightSimModule.flightModel.elevator_trim_position,
    rudderTrim: FlightSimModule.flightModel.rudder_trim_position,
  } satisfies JoystickInput & { actualFlaps: number; actualGear: number }
})
const computedJoystickOptions = computed(() =>
  activeAircraftType.value === 'B747'
    ? {
        flaps: [0, 1, 5, 10, 20, 25, 30].map((value) => ({ label: String(value), value })),
        gear: [
          { label: 'DN', value: 0 },
          { label: 'UP', value: 1 },
          { label: 'OFF', value: 2 },
        ],
      }
    : {
        flaps: [0, 10, 20, 30].map((value) => ({ label: String(value), value })),
        gear: [{ label: 'FIXED', value: 0 }],
      },
)

// The header carries the parking brake; the engine section carries the fuel
// cut-off. Both come from the metadata, so the C172 gets one switch and the
// B747 gets four without the panel naming either aircraft.
const joystickParkingBrake = computed<JoystickSwitch | undefined>(() => {
  const brake = (flightModelProps.value as Record<string, SimulationProperties>).parking_brake
  if (!brake) return undefined
  return {
    id: brake.id,
    label: 'PARK BRK',
    value: Boolean(brake.inputValue),
    title: brake.label,
  }
})

const joystickFuelSwitches = computed<JoystickSwitch[]>(() => {
  const properties = flightModelProps.value as Record<string, SimulationProperties>
  return Object.keys(properties)
    .filter((id) => /^engine(_[1-4])?_fuel_switch_state$/.test(id))
    .sort()
    .map((id) => {
      const property = properties[id]
      // B747 switches are numbered; the C172 has a single engine, shown as 1.
      const engineNumber = id.match(/_([1-4])_/)?.[1]
      return {
        id,
        label: engineNumber ?? '1',
        value: Boolean(property.inputValue),
        title: property.label,
      }
    })
})

const joystickProps = computed(() => ({
  externalInputs: computedJoystickInputs.value,
  combinedThrottle: activeAircraftType.value === 'B747',
  actualFlaps: computedJoystickInputs.value.actualFlaps,
  actualGear: computedJoystickInputs.value.actualGear,
  flapOptions: computedJoystickOptions.value.flaps,
  gearOptions: computedJoystickOptions.value.gear,
  parkingBrake: joystickParkingBrake.value,
  fuelSwitches: joystickFuelSwitches.value,
}))

const handleJoystickInput = (changes: Partial<JoystickInput>) => {
  if (!FlightSimModule) return
  applyJoystickChanges(FlightSimModule.flightModel, changes)
}

let metadataModel: ExtendedMainModule['flightModel'] | undefined
let metadataSimulation: ExtendedMainModule['simulation'] | undefined
let metadataModelId: number | undefined

let simUpdateInterval: ReturnType<typeof setInterval>
let layoutResizeTimer: ReturnType<typeof setTimeout> | undefined
let simDisposed = false
let cleanupSimListeners = () => {}
let manager: RemoteCallManager | undefined
// `simulation.world` creates a fresh embind handle per access. Keep the raw
// getter and publish the wrapped handle through the simulation instance so the
// panel catalog and direct lesson/script access share the mirrored object.
let rawSimulationWorldGetter: (() => ExtendedMainModule['simulation']['world']) | undefined
let wrappedSimulationWorld: ExtendedMainModule['simulation']['world'] = null

const handlePanelTabRequest = (event: Event) => {
  const detail = (event as CustomEvent<{ panelId: string; tabName: string }>).detail
  if (detail?.panelId && detail?.tabName) simFunctions.setTab(detail.panelId, detail.tabName)
}

// Lifecycle hooks
onBeforeMount(() => {
  initializeTheme()
})

onMounted(async () => {
  window.addEventListener('resize', suppressResizeWithoutCanvasContext, true)
  window.addEventListener('sim:request-panel-tab', handlePanelTabRequest)
  initializeModule({
    setStatus: updateLoadingStatus,
    monitorRunDependencies: monitorLoadingDependencies,
    locateFile: (path: string, prefix: string) => {
      if (path.endsWith('.wasm') || path.endsWith('.data')) {
        // In Vite, files in /public are accessed via the root '/'
        // use import.meta.env.BASE_URL to handle subdirectories automatically
        const base = import.meta.env.BASE_URL // Usually '/'
        // Remove any leading slash from the path to avoid '//'
        const cleanPath = path.startsWith('/') ? path.substring(1) : path
        return base + cleanPath
      }
      return prefix + path
    },
    canvas: (() => {
      const canvas = document.getElementById('canvas')
      return canvas
    })(),
    // Functions to be called from C++
    notifyUser: simFunctions.notifyUser,
    resetComponents: simFunctions.resetComponents,
    onLicenceState: (valid: boolean) => {
      // The periodic wasm check keeps the credentials of a session the app has
      // already discarded; it must not overwrite a more precise state.
      if (licenceState.value === 'signed-out' || licenceState.value === 'session-expired') return
      if (valid) {
        licenceRetries = 0
        clearLicenceRetry()
        setLicenceState('valid')
        return
      }
      // A client that never accepted our URL/token reports "invalid" forever;
      // that is not an answer about this account.
      if (!licenceRequestAccepted) return
      void explainLicenceFailure()
    }, // Update licence state
    // Sync flightmodel and airport world; the engine reports a reallocated world
    // through `airport_world_id`, so the layer catalog is rebuilt on that signal.
    syncFlightModel: () =>
      fetchSimData(FlightSimModule, initFlightModelParams, rebuildSimulationProperties),
  })
    .then((modules) => {
      if (simDisposed) {
        // Loading may finish after navigation. Do not install frontend work then.
        const glfw = modules[0].GLFW
        window.removeEventListener('keydown', glfw.onKeydown, true)
        window.removeEventListener('keypress', glfw.onKeyPress, true)
        window.removeEventListener('keyup', glfw.onKeyup, true)
        window.removeEventListener('blur', glfw.onBlur, true)
        return
      }
      GLFWModule = modules[0]
      FlightSimModule = modules[1]

      // Resolve the licence once at startup instead of waiting for the account panel to
      // mount. In the pilot layout no account UI exists until the classroom drawer is
      // opened, which previously left the cockpit status stuck on "Trial".
      // The session is re-validated first so a server-rejected token cannot keep
      // producing a "Trial" state with no way to recover.
      void resolveLicence().catch((error) => {
        console.error('Unable to start the licence check', error)
        setLicenceState('unreachable')
      })

      GLFWModule.GLFW.requestFullscreen = toggleFullscreen // Replace with custom implementation
      observeCanvasContainer()

      // Emscripten registers its keyboard handlers on window. Detach them first,
      // then install guarded window-level handlers so the flight keys keep working
      // when a control (for example an autopilot toggle) takes focus. Listening on
      // the canvas alone silently disabled the keyboard as soon as focus left it.
      window.removeEventListener('keydown', GLFWModule.GLFW.onKeydown, true)
      window.removeEventListener('keypress', GLFWModule.GLFW.onKeyPress, true)
      window.removeEventListener('keyup', GLFWModule.GLFW.onKeyup, true)
      window.removeEventListener('blur', GLFWModule.GLFW.onBlur, true)

      // Wrap keyboard handlers only after detaching Emscripten's original window listeners.
      // addEventListener/removeEventListener require the same function reference; wrapping first
      // leaves the original global handler active and causes Backspace/Tab to be prevented in inputs.
      // The manager must exist before metadata is built so rebuildSimulationProperties()
      // can wrap the world handle it captures.
      manager = createRemoteManager(FlightSimModule)
      initFlightModelParams()

      const canvas = document.getElementById('canvas')
      canvas?.focus()

      // Keys typed into form fields and editable content belong to the UI, not the sim.
      const isTypingTarget = (target: EventTarget | null) => {
        if (!(target instanceof Element)) return false
        if (target instanceof HTMLElement && target.isContentEditable) return true
        return (
          target.closest(
            'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
          ) !== null
        )
      }

      // Space/Enter belong to the focused control, or keyboard users could no
      // longer activate buttons and menu items.
      const isControlActivation = (event: KeyboardEvent) => {
        if (event.key !== ' ' && event.key !== 'Enter') return false
        return (
          event.target instanceof Element &&
          event.target.closest(
            'button, a[href], summary, [role="button"], [role="link"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="option"]',
          ) !== null
        )
      }

      // A focused slider (the throttle) owns its arrow/Home/End keys.
      const isSliderNavigation = (event: KeyboardEvent) => {
        const isNavigationKey =
          event.key.startsWith('Arrow') ||
          event.key === 'Home' ||
          event.key === 'End' ||
          event.key === 'PageUp' ||
          event.key === 'PageDown'
        return (
          isNavigationKey &&
          event.target instanceof Element &&
          event.target.closest('[role="slider"]') !== null
        )
      }

      const handleSimKeydown = (event: KeyboardEvent) => {
        if (event.defaultPrevented || event.isComposing) return
        // Tab moves focus between controls; the simulator does not use it.
        if (event.key === 'Tab') return
        // Escape is the app's "return focus to the cockpit" shortcut unless the
        // cockpit already owns the keyboard, where it keeps its native behaviour.
        if (event.key === 'Escape' && document.activeElement !== canvas) return
        if (isTypingTarget(event.target)) return
        // UI regions with their own shortcut layer (the classroom roster) opt out.
        if (
          event.target instanceof Element &&
          event.target.closest('[data-sim-keys-ignore]') !== null
        )
          return
        if (isControlActivation(event)) return
        if (isSliderNavigation(event)) return
        GLFWModule.GLFW.onKeydown(event)
      }

      // Forward every release so a key cannot stick if focus changes between its
      // keydown and keyup.
      const handleSimKeyup = (event: KeyboardEvent) => GLFWModule.GLFW.onKeyup(event)
      window.addEventListener('keydown', handleSimKeydown, true)
      window.addEventListener('keyup', handleSimKeyup, true)
      window.addEventListener('blur', GLFWModule.GLFW.onBlur, true)

      document.addEventListener('fullscreenchange', onFullscreenChange)
      loadingProgress.value = 100
      loadingStatus.value = 'Ready'
      sim_module_loaded.value = true
      simFunctions.notifyUser(
        'Flight Sim',
        `SIM: ${FlightSimModule.FLIGHTMODEL_VERSION} ${FlightSimModule.FLIGHTMODEL_BUILD_TIMESTAMP}
      UI: ${import.meta.env.VITE_GIT_SHA}`,
        2000,
        { hud: false },
      )

      const handleGlobalKeydown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (document.activeElement !== canvas) {
            e.preventDefault()
            canvas?.focus({ preventScroll: true })
          }
          return
        }

        // When editing a text input, we don't want the global keybindings to trigger.
        if (isTypingTarget(document.activeElement)) {
          return
        }

        // Ctrl + Shift + F to toggle fullscreen
        if (e.code === 'KeyL') {
          // Toggle between the two workspace layouts with the L key.
          const nextLayout =
            layout.value === LayoutTypes.INSTRUCTOR ? LayoutTypes.PILOT : LayoutTypes.INSTRUCTOR
          simFunctions.setLayout(nextLayout)
        }
        if (e.code === 'KeyF' && e.ctrlKey && e.shiftKey) {
          toggleFullscreen()
        }
      }
      document.addEventListener('keydown', handleGlobalKeydown)

      const stopStatusWatch = watch(simulationStatus, (newStatus) => {
        if (classroomComponentRef.value) {
          classroomComponentRef.value.sendStatus(newStatus)
        }
      })
      cleanupSimListeners = () => {
        document.removeEventListener('keydown', handleGlobalKeydown)
        window.removeEventListener('keydown', handleSimKeydown, true)
        window.removeEventListener('keyup', handleSimKeyup, true)
        window.removeEventListener('blur', GLFWModule.GLFW.onBlur, true)
        stopStatusWatch()
      }

      simUpdateInterval = setInterval(updateSim, update_interval_ms)
    })
    .catch((error) => {
      if (simDisposed) return
      loadingStatus.value = 'Unable to load simulator'
      loadingProgress.value = null
      console.error(error)
    })
})

onUnmounted(() => {
  simDisposed = true
  cleanupSimListeners()
  clearInterval(simUpdateInterval)
  clearTimeout(layoutResizeTimer)
  if (promptAttentionTimer !== null) clearTimeout(promptAttentionTimer)
  if (pilotAttentionTimer !== null) clearTimeout(pilotAttentionTimer)
  clearLicenceWatchdog()
  clearLicenceRetry()
  canvasResizeObserver?.disconnect()
  if (canvasResizeFrame !== null) cancelAnimationFrame(canvasResizeFrame)
  if (canvasResizeRetryFrame !== null) cancelAnimationFrame(canvasResizeRetryFrame)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  window.removeEventListener('resize', suppressResizeWithoutCanvasContext, true)
  window.removeEventListener('sim:request-panel-tab', handlePanelTabRequest)
})

// The 3D map renders on a sea-level ellipsoid, so its camera needs height above
// the ground rather than the aircraft's MSL altitude.
function mapAltitudeFt() {
  return Math.max(
    0,
    FlightSimModule.flightModel.altitude_ft - FlightSimModule.flightModel.ground_elevation_ft,
  )
}

async function updateSim() {
  fetchSimData(FlightSimModule, initFlightModelParams, rebuildSimulationProperties)
  renderSignal.value++
  // Let children receive a replacement aircraft catalog before sampling plots.
  await nextTick()
  if (simDisposed) return
  dataDisplayRef.value?.tickPlot()
  openLayersMapRef.value?.updateMap(
    FlightSimModule.flightModel.latitude,
    FlightSimModule.flightModel.longitude,
    mapAltitudeFt(),
    FlightSimModule.flightModel.pitch,
    FlightSimModule.flightModel.bank,
    FlightSimModule.flightModel.yaw,
  )
}

// Airport layers (`pavements_visible`, `runways_visible`, ...) belong to the
// world object, which the engine reallocates on a simulation reset while keeping
// the same airport id. The generated `fetchSimData` watches
// `simulation.airport_world_id` and calls back when that happens, so the catalog
// is rebuilt then rather than checking the handle on every UI tick.
function rebuildSimulationProperties() {
  const module = FlightSimModule
  if (!module) return
  const world = rawSimulationWorldGetter
    ? rawSimulationWorldGetter.call(module.simulation)
    : module.simulation.world
  // The world pointer is reallocated when the engine resets or changes airport;
  // generated `fetchSimData` reports the new pointer through `airport_world_id`
  // and calls back here. Wrap the fresh handle and make it the one every
  // `simulation.world` access receives, so the panel catalog and direct script
  // calls both mirror through the same object.
  if (manager && world) manager.wrapObject('FlightSimModule.simulation.world', world, ['set'])
  wrappedSimulationWorld = world
  if (world) module.world = world
  simulationProperties.value = {
    // `getSimulationControlsParameters` spreads the embind handle, which has no
    // own properties, so bind the catalog to the simulation object itself.
    ...trackSimulationValues(get_Parameters_graphics(module.simulation), renderSignal),
    ...(world ? trackSimulationValues(get_Parameters_World(world), renderSignal) : {}),
  }
}

function initFlightModelParams() {
  const { flightModel, simulation } = FlightSimModule
  const modelId = simulation.flight_model_id
  if (
    metadataModel === flightModel &&
    metadataSimulation === simulation &&
    metadataModelId === modelId
  )
    return

  flightModelProps.value = trackSimulationValues(
    getFlightModelParameters(flightModel),
    renderSignal,
  ) as ActiveFlightModelSimProps
  rebuildSimulationProperties()
  metadataModel = flightModel
  metadataSimulation = simulation
  metadataModelId = modelId
}

function createRemoteManager(FlightSimModule: ExtendedMainModule) {
  // Capture the generated `world` getter before shadowing it on the instance
  // with a stable, wrapped handle for every caller.
  const simulation = FlightSimModule.simulation
  for (
    let prototype = Object.getPrototypeOf(simulation);
    prototype;
    prototype = Object.getPrototypeOf(prototype)
  ) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'world')
    if (descriptor?.get) {
      rawSimulationWorldGetter = descriptor.get
      break
    }
  }
  if (rawSimulationWorldGetter) {
    Object.defineProperty(simulation, 'world', {
      configurable: true,
      enumerable: true,
      get: () => wrappedSimulationWorld ?? rawSimulationWorldGetter?.call(simulation) ?? null,
    })
  }

  // todo, enable broadcast only if instructor
  // Rationale: student does not send data
  let remoteManager: RemoteCallManager
  remoteManager = new RemoteCallManager(broadcast, (path, result) => {
    const root = path[0]
    const method = path.at(-1)
    const isFlightModelSwitch =
      root === 'FlightSimModule.simulation' &&
      (method === 'set_flight_model_b747' || method === 'set_flight_model_c172')

    if (!isFlightModelSwitch || !result) return

    FlightSimModule.flightModel = result as ExtendedMainModule['flightModel']
    remoteManager.wrapObject('FlightSimModule.flightModel', FlightSimModule.flightModel, ['set'])
    initFlightModelParams()
  })
  remoteManager.wrapObject('simFunctions', simFunctions, [
    'notifyUser',
    'resetComponents',
    'resetPanels',
    'setDataView',
    'setPlotView',
    'replacePlot',
    'removePlot',
    'setPilotView',
    'setLayout',
    'setVisuals',
    'setTheme',
    'setMap',
    'setTab',
  ])
  remoteManager.wrapObject('GLFW', GLFWModule.GLFW, ['onKeydown', 'onKeyup'])
  remoteManager.wrapObject('FlightSimModule.simulation', FlightSimModule.simulation, [
    'set',
    'reset',
  ])
  remoteManager.wrapObject('FlightSimModule.flightModel', FlightSimModule.flightModel, ['set'])

  // `approachReposition` is a module-level embind function, not a method on
  // `simulation`. Wrap a holder and publish its wrapped function back on the
  // module so both the panel and direct script calls are mirrored.
  const engineApproachReposition = FlightSimModule.approachReposition.bind(FlightSimModule)
  const approachCalls = {
    approachReposition: (...args: Parameters<ExtendedMainModule['approachReposition']>) =>
      engineApproachReposition(...args),
  }
  remoteManager.wrapObject('FlightSimModule.approach', approachCalls, ['approachReposition'])
  FlightSimModule.approachReposition = approachCalls.approachReposition

  if (dataDisplayRef && dataDisplayRef.value) {
    remoteManager.wrapObject('dataDisplayRef.value', dataDisplayRef.value, [
      'setDataView',
      'setPlotView',
      'reset',
      'showAll',
      'hideAll',
    ])
  }
  if (editorComponentRef) {
    remoteManager.wrapObject('editorComponentRef', editorComponentRef, ['reset'])
  }
  return remoteManager

  // Dont mirror checkPoint, it defies its purpose. checkpoint is meant to be used as indicator when a simulaton
  // manager.wrapObject("classroomComponentRef", classroomComponentRef, ["sendCheckPoint"])
}
</script>

<style scoped>
.avionics-control-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.25rem;
}

.sim-loading-overlay {
  font-family: 'Orbitron', sans-serif;
}

.sim-loading-matrix {
  display: grid;
  grid-template-columns: repeat(5, 0.375rem);
  gap: 0.375rem;
  filter: drop-shadow(0 0 3px rgb(var(--color-panelActive) / 0.35));
}

.sim-loading-dot {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 1px;
  background: rgb(var(--color-panelActive));
  opacity: 0.14;
  animation: sim-loading-scan 1.25s ease-in-out infinite;
}

.sim-loading-dot:nth-child(5n + 1) {
  animation-delay: 0ms;
}

.sim-loading-dot:nth-child(5n + 2) {
  animation-delay: 80ms;
}

.sim-loading-dot:nth-child(5n + 3) {
  animation-delay: 160ms;
}

.sim-loading-dot:nth-child(5n + 4) {
  animation-delay: 240ms;
}

.sim-loading-dot:nth-child(5n + 5) {
  animation-delay: 320ms;
}

.sim-loading-indeterminate {
  width: 35%;
  animation: sim-loading-progress 1.2s ease-in-out infinite;
}

@keyframes sim-loading-scan {
  0%,
  55%,
  100% {
    opacity: 0.14;
    transform: scale(0.72);
  }
  25% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes sim-loading-progress {
  0% {
    transform: translateX(-110%);
  }
  100% {
    transform: translateX(310%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sim-loading-dot,
  .sim-loading-indeterminate {
    animation: none;
  }

  .sim-loading-dot:nth-child(2n + 1) {
    opacity: 0.65;
    transform: none;
  }
}

/* Canvas fit */
#canvas {
  object-fit: contain;
}
</style>
