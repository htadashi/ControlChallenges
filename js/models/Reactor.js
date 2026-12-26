'use strict';
if (typeof Models === 'undefined') var Models = {};

// Continuous stirred tank reactor (CSTR) with cooling jacket and an
// exothermic first order reaction A -> B.
//
//   dC/dt = (1 - C) / tau - k(T) * C
//   dT/dt = (feedTemp - T) / tau + heatOfReaction * k(T) * C + cooling * (coolantTemp - T)
//   k(T)  = k0 * exp(-activationTemp / T[Kelvin])
//
// C is the concentration of A relative to the feed, 1 - C is the conversion.
// The parameters are those of the well known example in Seborg et al., "Process
// Dynamics and Control", with all rates divided by ten. The steady state at
// 77 degrees Celsius with a coolant temperature of 27 degrees is unstable.
//
// One second of simulation represents one minute of process time.
// Units: degrees Celsius, minutes.
Models.Reactor = function(params)
{
    var nVars = Object.keys(this.vars).length;
    for(var i = 0; i < nVars; i++)
    {
        var key = Object.keys(this.vars)[i];
        this[key] = (typeof params[key] == 'undefined')?this.vars[key]:params[key];
    }
    this.feedTemp = this.feedTempSteps[0];

    this.trend = new TrendPlot({
        timeWindow: this.timeWindow,
        timeLabel: 'Time [min]',
        panels: [
            {title: 'Temperature [\u00B0C]', min: 20, max: 110, ticks: [20, 50, 80, 110], series: [
                {key: 'temperature', label: 'reactor', color: '#2a78d6'},
                {key: 'setpoint', label: 'setpoint', color: '#52514e', dashed: true}]},
            {title: 'Coolant [\u00B0C]', min: 0, max: 60, ticks: [0, 30, 60], series: [
                {key: 'coolantTemp', label: 'coolant', color: '#eb6834'}]},
        ],
    });
    this.recordTrend();
}

Models.Reactor.prototype.vars = 
{
    tau: 10,                // residence time [min]
    k0: 7.2e9,              // [1/min]
    activationTemp: 8750,   // [K]
    heatOfReaction: 209.2,  // adiabatic temperature rise [K]
    cooling: 0.2092,        // [1/min]
    jacketLag: 1,           // [min]
    concentration: 0.5,
    temperature: 80,
    coolantTemp: 27,
    coolant_cmd: 27,
    minCoolantTemp: 5,
    maxCoolantTemp: 60,
    feedTemp: 77,
    feedTempSteps: [77],    // the next step occurs when the temperature was on target for holdTime
    stepsCompleted: 0,
    feedChange: 0,          // size and time of the last step
    feedChangeTime: -Infinity,
    setpoint: 77,
    tolerance: 1,
    holdTime: 5,
    holdTimer: 0,
    maxTemp: 110,           // runaway
    minTemp: -Infinity,     // the reaction has died
    timeWindow: 40,
    T: 0,
};

Models.Reactor.prototype.simulate = function (dt, controlFunc)
{
    var input = controlFunc({temperature:this.temperature,setpoint:this.setpoint,T:this.T}); // call user controller
    if(typeof input != 'number' || isNaN(input)) throw "Error: The controlFunction must return a number.";
    this.coolant_cmd = Math.max(this.minCoolantTemp,Math.min(this.maxCoolantTemp,input)); // input limits

    integrationStep(this, ['concentration', 'temperature', 'coolantTemp'], dt);

    if(Math.abs(this.temperature - this.setpoint) < this.tolerance)
        this.holdTimer += dt;
    else
        this.holdTimer = 0;

    if(this.holdTimer > this.holdTime && !this.completed())
    {
        this.stepsCompleted++;
        if(!this.completed())
        {
            const newFeedTemp = this.feedTempSteps[this.stepsCompleted];
            this.feedChange = newFeedTemp - this.feedTemp;
            this.feedChangeTime = this.T;
            this.feedTemp = newFeedTemp;
            this.trend.mark(this.T, 'feed ' + (this.feedChange > 0 ? '+' : '\u2212') + Math.abs(this.feedChange));
            this.holdTimer = 0;
        }
    }

    this.recordTrend();
}

Models.Reactor.prototype.ode = function (x)
{
    const reactionRate = this.k0 * Math.exp(-this.activationTemp / (x[1] + 273.15)) * x[0];
    return [
        (1 - x[0]) / this.tau - reactionRate,
        (this.feedTemp - x[1]) / this.tau + this.heatOfReaction * reactionRate + this.cooling * (x[2] - x[1]),
        (this.coolant_cmd - x[2]) / this.jacketLag
    ];
}

// Held the setpoint at every feed temperature.
Models.Reactor.prototype.completed = function () { return this.stepsCompleted >= this.feedTempSteps.length; }

Models.Reactor.prototype.runaway = function () { return this.temperature >= this.maxTemp; }

Models.Reactor.prototype.extinct = function () { return this.temperature <= this.minTemp; }

Models.Reactor.prototype.recordTrend = function ()
{
    this.trend.sample(this.T, {temperature: this.temperature, setpoint: this.setpoint, coolantTemp: this.coolantTemp});
}

Models.Reactor.prototype.draw = function (ctx, canvas)
{
    this.drawReactor(ctx);
    this.trend.draw(ctx, -3.8, -3.9, 7.4, 3.7);
}

Models.Reactor.prototype.drawReactor = function (ctx)
{
    const wall = '#333366';
    const color = t => temperatureColor(t, 50, 50);
    const W = 0.85, H = 1.6;    // vessel half width and height
    const J = 0.2;              // jacket width
    const level = 1.25;         // liquid level
    const pipeR = 0.07;

    ctx.save();
    ctx.translate(-0.3, 0.3);
    ctx.strokeStyle = wall;

    // jacket
    ctx.fillStyle = color(this.coolantTemp);
    ctx.fillRect(-W-J, -J, 2*(W+J), level+J);
    ctx.lineWidth = 0.04;
    ctx.strokeRect(-W-J, -J, 2*(W+J), level+J);

    // vessel and contents
    ctx.fillStyle = '#eeeeff';
    ctx.fillRect(-W, 0, 2*W, H);
    ctx.fillStyle = color(this.temperature);
    ctx.fillRect(-W, 0, 2*W, level);
    drawLine(ctx, -W, H, -W, 0, 0.05);
    drawLine(ctx, -W, 0, W, 0, 0.05);
    drawLine(ctx, W, 0, W, H, 0.05);

    // feed
    ctx.fillStyle = color(this.feedTemp);
    ctx.fillRect(-W-1.2, 1.75-pipeR, 1.45+pipeR, 2*pipeR);
    ctx.fillRect(-W+0.25-pipeR, level, 2*pipeR, 1.75-level);
    TrendPlot.text(ctx, 'feed', -W-1.3, 1.87, 0.19, 'right', TrendPlot.INK);
    TrendPlot.text(ctx, this.feedTemp.toFixed(1) + ' \u00B0C', -W-1.3, 1.63, 0.19, 'right', TrendPlot.INK);
    if(this.T - this.feedChangeTime < 5)
    {
        // The change is too small to notice in the color, so point it out for a while.
        const up = this.feedChange > 0;
        const highlight = up ? '#d73027' : '#2a78d6';
        ctx.strokeStyle = highlight;
        ctx.lineWidth = 0.05;
        ctx.strokeRect(-W-2.35, 1.48, 1.12, 0.54);
        drawArrow(ctx, -W-2.6, up ? 1.55 : 1.95, 0, up ? 0.4 : -0.4, 0.07, 0.05);
        ctx.strokeStyle = wall;
    }

    // product
    ctx.fillStyle = color(this.temperature);
    ctx.fillRect(W, level-0.12-pipeR, 1.2, 2*pipeR);
    drawLine(ctx, W, level-0.12+pipeR, W+1.2, level-0.12+pipeR, 0.03);
    drawLine(ctx, W, level-0.12-pipeR, W+1.2, level-0.12-pipeR, 0.03);
    TrendPlot.text(ctx, 'conversion ' + Math.round(100*(1-this.concentration)) + '%', W+0.35, level+0.17, 0.19, 'left', TrendPlot.INK);

    // coolant
    drawArrow(ctx, -W-J-0.9, 0.1, 0.8, 0, 0.06, 0.04);
    drawArrow(ctx, W+J+0.1, 0.1, 0.8, 0, 0.06, 0.04);
    TrendPlot.text(ctx, 'coolant', -W-J-0.15, 0.55, 0.19, 'right', TrendPlot.INK);
    TrendPlot.text(ctx, this.coolantTemp.toFixed(1) + ' \u00B0C', -W-J-0.15, 0.32, 0.19, 'right', TrendPlot.INK);

    // stirrer
    const blade = 0.35 * Math.cos(6*this.T);
    drawLine(ctx, 0, H+0.1, 0, 0.25, 0.04);
    drawLine(ctx, -blade, 0.25, blade, 0.25, 0.1);

    TrendPlot.text(ctx, this.temperature.toFixed(1) + ' \u00B0C', 0.08, 0.8, 0.18, 'left', TrendPlot.INK);

    if(this.runaway())
        TrendPlot.text(ctx, 'RUNAWAY!', W+0.35, 0.6, 0.32, 'left', '#990000');
    else if(this.extinct())
        TrendPlot.text(ctx, 'REACTION DIED!', W+0.35, 0.6, 0.26, 'left', '#990000');
    ctx.restore();
}

Models.Reactor.prototype.infoText = function ()
{
    return  "/* Temperature [\u00B0C]      */ reactor.temperature = " + round(this.temperature,2)
        + "\n/* Desired temp. [\u00B0C]    */ reactor.setpoint    = " + round(this.setpoint,2)
        + "\n/* Simulation time [min] */ reactor.T           = " + round(this.T,2)
        + "\n/* Time on target [min]  */ " + round(this.holdTimer,2) + " / " + this.holdTime
        + "\n/* Feeds mastered        */ " + this.stepsCompleted + " / " + this.feedTempSteps.length;
}
