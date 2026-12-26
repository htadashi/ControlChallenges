'use strict';
if (typeof Models === 'undefined') var Models = {};

// Shower with a long pipe between the mixing valve and the shower head.
//
//   lag * dTmix/dt = coldTemp + valve * (hotTemp - coldTemp) - Tmix
//   temperature(t) = Tmix(t - deadTime)
//
// This is a first order plus dead time (FOPDT) process from the valve to the
// temperature. The total flow is constant. Units: degrees Celsius, seconds.
Models.Shower = function(params)
{
    var nVars = Object.keys(this.vars).length;
    for(var i = 0; i < nVars; i++)
    {
        var key = Object.keys(this.vars)[i];
        this[key] = (typeof params[key] == 'undefined')?this.vars[key]:params[key];
    }
    this.pipe = []; // water in the pipe, one entry per time step, shower head first
    this.mixTemp = this.temperature = this.coldTemp;
    this.setpoint = this.steps[0].setpoint;
    this.hotTemp = this.steps[0].hotTemp;

    this.trend = new TrendPlot({
        timeWindow: this.timeWindow,
        timeLabel: 'Time [s]',
        panels: [
            {title: 'Temperature [\u00B0C]', min: 10, max: 50, ticks: [10, 30, 50], series: [
                {key: 'temperature', label: 'shower', color: '#2a78d6'},
                {key: 'setpoint', label: 'setpoint', color: '#52514e', dashed: true}]},
            {title: 'Hot water valve', min: 0, max: 1, ticks: [0, 0.5, 1], series: [
                {key: 'valve', label: 'valve', color: '#eb6834'}]},
        ],
    });
    this.recordTrend();
}

Models.Shower.prototype.vars = 
{
    deadTime: 3,
    lag: 4,
    coldTemp: 10,
    steps: [{setpoint: 38, hotTemp: 60}], // the next step occurs when the temperature was on target for holdTime
    stepsCompleted: 0,
    hotTempChange: 0,       // size and time of the last change
    hotTempChangeTime: -Infinity,
    tolerance: 1,
    holdTime: 5,
    holdTimer: 0,
    maxTemp: 48,
    timeLimit: Infinity, // the boiler is empty after this time
    timeWindow: 40,
    valve: 0,
    T: 0,
};

Models.Shower.prototype.simulate = function (dt, controlFunc)
{
    var input = controlFunc({temperature:this.temperature,setpoint:this.setpoint,T:this.T}); // call user controller
    if(typeof input != 'number' || isNaN(input)) throw "Error: The controlFunction must return a number.";
    this.valve = Math.max(0,Math.min(1,input)); // input limits

    if(this.pipe.length == 0)
        for(let i = 0; i < Math.round(this.deadTime / dt); i++) this.pipe.push(this.mixTemp);

    integrationStep(this, ['mixTemp'], dt);
    this.pipe.push(this.mixTemp);
    this.temperature = this.pipe.shift();

    if(Math.abs(this.temperature - this.setpoint) < this.tolerance)
        this.holdTimer += dt;
    else
        this.holdTimer = 0;

    if(this.holdTimer > this.holdTime && !this.completed())
    {
        this.stepsCompleted++;
        if(!this.completed())
        {
            this.setpoint = this.steps[this.stepsCompleted].setpoint;
            const newHotTemp = this.steps[this.stepsCompleted].hotTemp;
            if(newHotTemp != this.hotTemp)
            {
                this.hotTempChange = newHotTemp - this.hotTemp;
                this.hotTempChangeTime = this.T;
                this.trend.mark(this.T, 'hot ' + (this.hotTempChange > 0 ? '+' : '\u2212') + Math.abs(this.hotTempChange));
            }
            this.hotTemp = newHotTemp;
            this.holdTimer = 0;
        }
    }

    this.recordTrend();
}

Models.Shower.prototype.ode = function (x)
{
    return [(this.coldTemp + this.valve * (this.hotTemp - this.coldTemp) - x[0]) / this.lag];
}

// Held the setpoint in every step.
Models.Shower.prototype.completed = function () { return this.stepsCompleted >= this.steps.length; }

Models.Shower.prototype.tooHot = function () { return this.temperature >= this.maxTemp; }

Models.Shower.prototype.boilerEmpty = function () { return !this.completed() && this.T >= this.timeLimit; }

Models.Shower.prototype.recordTrend = function ()
{
    this.trend.sample(this.T, {temperature: this.temperature, setpoint: this.setpoint, valve: this.valve});
}

Models.Shower.prototype.draw = function (ctx, canvas)
{
    this.drawShower(ctx);
    this.trend.draw(ctx, -3.8, -3.9, 7.4, 3.7);
}

Models.Shower.prototype.waterColor = function (temperature) { return temperatureColor(temperature, 32, 18); }

Models.Shower.prototype.drawShower = function (ctx)
{
    const pipeY = 1.8, pipeR = 0.1;     // center line and radius of the pipe
    const valveX = -1.9, headX = 2.4;
    const wall = '#333366';

    ctx.save();

    // boiler
    const boiler = {x: -3.5, y: 0.35, w: 0.9, h: 1.65};
    const left = Math.max(0, 1 - this.T / this.timeLimit);
    ctx.fillStyle = this.waterColor(this.hotTemp);
    ctx.fillRect(boiler.x, boiler.y, boiler.w, boiler.h * left);
    ctx.fillRect(boiler.x + boiler.w, pipeY-pipeR, valveX-boiler.x-boiler.w, 2*pipeR);
    ctx.strokeStyle = wall;
    ctx.lineWidth = 0.05;
    ctx.strokeRect(boiler.x, boiler.y, boiler.w, boiler.h);
    TrendPlot.text(ctx, 'hot ' + this.hotTemp + ' \u00B0C', boiler.x + boiler.w/2, 0.15, 0.19, 'center', TrendPlot.INK);
    if(this.T - this.hotTempChangeTime < 5)
        drawChangeHighlight(ctx, boiler.x - 0.1, 0.01, boiler.w + 0.2, 0.27, this.hotTempChange > 0);

    // cold supply
    ctx.fillStyle = this.waterColor(this.coldTemp);
    ctx.fillRect(valveX-pipeR, 0.35, 2*pipeR, pipeY-0.35);
    drawLine(ctx, valveX-pipeR, 0.35, valveX-pipeR, pipeY-pipeR, 0.03);
    drawLine(ctx, valveX+pipeR, 0.35, valveX+pipeR, pipeY-pipeR, 0.03);
    TrendPlot.text(ctx, 'cold', valveX, 0.15, 0.19, 'center', TrendPlot.INK);

    // The water in the pipe. A change at the valve travels to the shower head.
    const n = 80;
    const dx = (headX + pipeR - valveX) / n;
    for(let i = 0; i < n; i++)
    {
        const idx = Math.floor((1 - (i+0.5)/n) * this.pipe.length);
        ctx.fillStyle = this.waterColor(this.pipe.length ? this.pipe[idx] : this.mixTemp);
        ctx.fillRect(valveX + i*dx, pipeY-pipeR, dx+0.01, 2*pipeR);
    }
    drawLine(ctx, boiler.x+boiler.w, pipeY+pipeR, headX+pipeR, pipeY+pipeR, 0.03);
    drawLine(ctx, boiler.x+boiler.w, pipeY-pipeR, valveX-pipeR, pipeY-pipeR, 0.03);
    drawLine(ctx, valveX+pipeR, pipeY-pipeR, headX-pipeR, pipeY-pipeR, 0.03);
    drawLine(ctx, headX+pipeR, pipeY+pipeR, headX+pipeR, pipeY-pipeR, 0.03);

    // mixing valve
    ctx.fillStyle = '#eb6834';
    ctx.beginPath();
    ctx.arc(valveX, pipeY, 0.2, 0, 2*Math.PI);
    ctx.fill();
    TrendPlot.text(ctx, Math.round(100*this.valve) + '% hot', valveX+0.25, pipeY-0.35, 0.19, 'left', TrendPlot.INK);

    // water jet
    const color = this.waterColor(this.temperature);
    ctx.strokeStyle = color;
    ctx.setLineDash([0.12, 0.1]);
    ctx.lineDashOffset = -2 * (this.T % 0.22);
    for(let i = -2; i <= 2; i++) drawLine(ctx, headX+0.09*i, pipeY-0.3, headX+0.17*i, 0, 0.035);
    ctx.setLineDash([]);

    // shower head
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.moveTo(headX-pipeR, pipeY-pipeR);
    ctx.lineTo(headX+pipeR, pipeY-pipeR);
    ctx.lineTo(headX+0.28, pipeY-0.28);
    ctx.lineTo(headX-0.28, pipeY-0.28);
    ctx.closePath();
    ctx.fill();

    // person
    ctx.strokeStyle = wall;
    ctx.lineCap = 'round';
    drawLine(ctx, headX, 0.8, headX, 0.4, 0.07);
    drawLine(ctx, headX, 0.4, headX-0.15, 0, 0.07);
    drawLine(ctx, headX, 0.4, headX+0.15, 0, 0.07);
    drawLine(ctx, headX, 0.7, headX-0.22, 0.45, 0.07);
    drawLine(ctx, headX, 0.7, headX+0.22, 0.45, 0.07);
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(headX, 0.95, 0.16, 0, 2*Math.PI);
    ctx.fill();
    TrendPlot.text(ctx, this.temperature.toFixed(1) + ' \u00B0C', headX-0.6, 0.95, 0.24, 'right', TrendPlot.INK);

    if(this.tooHot())
        TrendPlot.text(ctx, 'TOO HOT!', 0.1, 0.4, 0.32, 'center', '#990000');
    else if(this.boilerEmpty())
        TrendPlot.text(ctx, 'OUT OF HOT WATER!', 0.1, 0.4, 0.32, 'center', '#990000');
    ctx.restore();
}

Models.Shower.prototype.infoText = function ()
{
    return  "/* Temperature [\u00B0C]    */ shower.temperature = " + round(this.temperature,2)
        + "\n/* Desired temp. [\u00B0C]  */ shower.setpoint    = " + round(this.setpoint,2)
        + "\n/* Simulation time [s] */ shower.T           = " + round(this.T,2)
        + (this.timeLimit < Infinity ? " / " + this.timeLimit : "")
        + "\n/* Time on target [s]  */ " + round(this.holdTimer,2) + " / " + this.holdTime
        + "\n/* Steps mastered      */ " + this.stepsCompleted + " / " + this.steps.length;
}
