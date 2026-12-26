'use strict';
if (typeof Models === 'undefined') var Models = {};

// Stirred tank in which acidic wastewater is neutralized with a strong base.
//
//   tau * dx/dt = -acid + valve * baseStrength - x
//
// x is the excess of strong base over strong acid. This "reaction invariant"
// is not changed by the neutralization itself, so its dynamics are linear. The pH
// follows from the charge balance, with a weak acid as a buffer (the titration curve):
//
//   x = Kw/H - H + buffer * Ka / (Ka + H),   H = 10^-pH
//
// The pH probe sits in a sample line, which adds a dead time.
//
// One second of simulation represents one minute of process time.
// Units: mmol/L, minutes.
Models.Neutralization = function(params)
{
    var nVars = Object.keys(this.vars).length;
    for(var i = 0; i < nVars; i++)
    {
        var key = Object.keys(this.vars)[i];
        this[key] = (typeof params[key] == 'undefined')?this.vars[key]:params[key];
    }
    this.acid = this.steps[0].acid;
    this.setpoint = this.steps[0].setpoint;
    this.excessBase = -this.acid; // the tank is full of untreated wastewater
    this.pH = this.measuredPH = this.pHof(this.excessBase);
    this.sampleLine = []; // pH in the sample line, one entry per time step, probe first

    this.trend = new TrendPlot({
        timeWindow: this.timeWindow,
        timeLabel: 'Time [min]',
        panels: [
            {title: 'pH', min: 2, max: 12, ticks: [2, 7, 12], series: [
                {key: 'pH', label: 'pH', color: '#2a78d6'},
                {key: 'setpoint', label: 'setpoint', color: '#52514e', dashed: true}]},
            {title: 'Base valve', min: 0, max: 1, ticks: [0, 0.5, 1], series: [
                {key: 'valve', label: 'valve', color: '#eb6834'}]},
        ],
    });
    this.recordTrend();
}

Models.Neutralization.prototype.vars = 
{
    tau: 10,                // residence time [min]
    valveLag: 0.5,          // [min]
    deadTime: 1,            // [min]
    baseStrength: 10,       // base added with a fully open valve [mmol/L]
    buffer: 0.5,            // total weak acid [mmol/L]
    pKa: 6.35,
    steps: [{setpoint: 7, acid: 5}], // the next step occurs when the pH was on target for holdTime
    stepsCompleted: 0,
    acidRose: false,        // direction and time of the last change
    acidChangeTime: -Infinity,
    valve: 0,
    valve_cmd: 0,
    setpoint: 7,
    tolerance: 0.2,
    holdTime: 5,
    holdTimer: 0,
    maxPH: 10,
    timeLimit: Infinity,
    timeWindow: 60,
    T: 0,
};

Models.Neutralization.prototype.simulate = function (dt, controlFunc)
{
    var input = controlFunc({pH:this.measuredPH,setpoint:this.setpoint,T:this.T}); // call user controller
    if(typeof input != 'number' || isNaN(input)) throw "Error: The controlFunction must return a number.";
    this.valve_cmd = Math.max(0,Math.min(1,input)); // input limits

    if(this.sampleLine.length == 0)
        for(let i = 0; i < Math.round(this.deadTime / dt); i++) this.sampleLine.push(this.pH);

    integrationStep(this, ['excessBase', 'valve'], dt);
    this.pH = this.pHof(this.excessBase);
    this.sampleLine.push(this.pH);
    this.measuredPH = this.sampleLine.shift();

    if(Math.abs(this.pH - this.setpoint) < this.tolerance)
        this.holdTimer += dt;
    else
        this.holdTimer = 0;

    if(this.holdTimer > this.holdTime && !this.completed())
    {
        this.stepsCompleted++;
        if(!this.completed())
        {
            this.setpoint = this.steps[this.stepsCompleted].setpoint;
            const newAcid = this.steps[this.stepsCompleted].acid;
            if(newAcid != this.acid)
            {
                this.acidRose = newAcid > this.acid;
                this.acidChangeTime = this.T;
                // Show only the direction. The acid is not measured.
                this.trend.mark(this.T, this.acidRose ? 'acid up' : 'acid down');
            }
            this.acid = newAcid;
            this.holdTimer = 0;
        }
    }

    this.recordTrend();
}

Models.Neutralization.prototype.ode = function (x)
{
    return [
        (-this.acid + this.baseStrength * x[1] - x[0]) / this.tau,
        (this.valve_cmd - x[1]) / this.valveLag
    ];
}

// Titration curve: excess base that results in a given pH [mmol/L]
Models.Neutralization.prototype.titration = function (pH)
{
    return Math.pow(10, pH-11) - Math.pow(10, 3-pH) + this.buffer / (1 + Math.pow(10, this.pKa-pH));
}

// Inverse of the titration curve, by bisection
Models.Neutralization.prototype.pHof = function (excessBase)
{
    let low = 0, high = 14;
    for(let i = 0; i < 40; i++)
    {
        const middle = (low + high) / 2;
        if(this.titration(middle) < excessBase) low = middle; else high = middle;
    }
    return (low + high) / 2;
}

// Held the setpoint in every step.
Models.Neutralization.prototype.completed = function () { return this.stepsCompleted >= this.steps.length; }

Models.Neutralization.prototype.tooAlkaline = function () { return this.pH >= this.maxPH; }

Models.Neutralization.prototype.basinFull = function () { return !this.completed() && this.T >= this.timeLimit; }

Models.Neutralization.prototype.recordTrend = function ()
{
    this.trend.sample(this.T, {pH: this.pH, setpoint: this.setpoint, valve: this.valve});
}

Models.Neutralization.prototype.draw = function (ctx, canvas)
{
    this.drawTank(ctx);
    this.drawTitrationCurve(ctx, 1.75, 0.45, 1.9, 1.45);
    this.trend.draw(ctx, -3.8, -3.9, 7.4, 3.7);
}

// Colors similar to a universal indicator: red (acidic) - green (neutral) - purple (alkaline)
Models.Neutralization.prototype.indicatorColor = function (pH)
{
    const colors = [[2,[226,72,60]], [4,[242,150,60]], [5.5,[238,210,80]], [7,[110,190,100]], [8.5,[70,165,170]], [10,[75,110,200]], [12,[125,80,175]]];
    if(pH <= colors[0][0]) return 'rgb(' + colors[0][1].join(',') + ')';
    for(let i = 1; i < colors.length; i++)
    {
        if(pH > colors[i][0]) continue;
        const s = (pH - colors[i-1][0]) / (colors[i][0] - colors[i-1][0]);
        return 'rgb(' + colors[i][1].map((c,k) => Math.round(colors[i-1][1][k] + s * (c - colors[i-1][1][k]))).join(',') + ')';
    }
    return 'rgb(' + colors[colors.length-1][1].join(',') + ')';
}

Models.Neutralization.prototype.drawTank = function (ctx)
{
    const wall = '#333366';
    const W = 0.85, H = 1.55;   // half width and height
    const level = 1.2;
    const pipeY = 1.75, pipeR = 0.07;
    const baseX = 0.45;
    const color = this.indicatorColor(this.pH);

    ctx.save();
    ctx.translate(-1.35, 0.3);

    // acidic wastewater
    ctx.fillStyle = this.indicatorColor(this.pHof(-this.acid));
    ctx.fillRect(-W-0.6, pipeY-pipeR, 0.9+pipeR, 2*pipeR);
    ctx.fillRect(-W+0.3-pipeR, level, 2*pipeR, pipeY-level);
    TrendPlot.text(ctx, 'acid', -W-0.7, pipeY, 0.19, 'right', TrendPlot.INK);
    if(this.T - this.acidChangeTime < 5)
        drawChangeHighlight(ctx, -W-1.25, pipeY-0.17, 0.62, 0.34, this.acidRose);

    // base, line width shows the flow rate
    const stream = 2*pipeR * this.valve;
    ctx.fillStyle = this.indicatorColor(12);
    ctx.fillRect(baseX-stream/2, level, stream, 0.65);
    ctx.fillStyle = '#eb6834';
    ctx.beginPath();
    ctx.moveTo(baseX-0.15, 2.0);
    ctx.lineTo(baseX+0.15, 2.0);
    ctx.lineTo(baseX-0.15, 1.7);
    ctx.lineTo(baseX+0.15, 1.7);
    ctx.closePath();
    ctx.fill();
    TrendPlot.text(ctx, 'base ' + (100*this.valve).toFixed(1) + '%', baseX+0.25, 1.85, 0.19, 'left', TrendPlot.INK);

    // contents and outlet
    ctx.fillStyle = color;
    ctx.fillRect(-W, 0, 2*W, level);
    ctx.fillRect(W, 0.2-pipeR, 0.7, 2*pipeR);
    ctx.strokeStyle = wall;
    drawLine(ctx, -W, H, -W, 0, 0.05);
    drawLine(ctx, -W, 0, W, 0, 0.05);
    drawLine(ctx, W, H, W, 0.2+pipeR, 0.05);
    drawLine(ctx, W, 0.2+pipeR, W+0.7, 0.2+pipeR, 0.03);
    drawLine(ctx, W, 0.2-pipeR, W+0.7, 0.2-pipeR, 0.03);

    // stirrer
    const blade = 0.3 * Math.cos(6*this.T);
    drawLine(ctx, 0, H+0.1, 0, 0.2, 0.04);
    drawLine(ctx, -blade, 0.2, blade, 0.2, 0.1);

    TrendPlot.text(ctx, 'pH ' + this.pH.toFixed(1), 0.08, 0.7, 0.22, 'left', TrendPlot.INK);

    if(this.tooAlkaline())
        TrendPlot.text(ctx, 'TOO ALKALINE!', 0, -0.2, 0.24, 'center', '#990000');
    else if(this.basinFull())
        TrendPlot.text(ctx, 'BASIN FULL!', 0, -0.2, 0.24, 'center', '#990000');
    ctx.restore();
}

// pH over the excess of base, with the present state of the tank
Models.Neutralization.prototype.drawTitrationCurve = function (ctx, x, y, width, height)
{
    const minPH = 2, maxPH = 12;
    const maxExcess = this.buffer + 2, minExcess = -6;
    const toX = v => x + width * (Math.max(minExcess, Math.min(maxExcess, v)) - minExcess) / (maxExcess - minExcess);
    const toY = v => y + height * (Math.max(minPH, Math.min(maxPH, v)) - minPH) / (maxPH - minPH);

    ctx.save();
    ctx.strokeStyle = TrendPlot.GRID;
    for(const tick of [2, 7, 12])
    {
        drawLine(ctx, x, toY(tick), x + width, toY(tick), 0.015);
        TrendPlot.text(ctx, '' + tick, x - 0.08, toY(tick), 0.17, 'right', TrendPlot.INK_MUTED);
    }
    TrendPlot.text(ctx, 'titration curve', x, y + height + 0.17, 0.17, 'left', TrendPlot.INK);
    TrendPlot.text(ctx, 'excess of base', x + width/2, y - 0.17, 0.17, 'center', TrendPlot.INK_MUTED);

    ctx.strokeStyle = TrendPlot.INK_MUTED;
    ctx.setLineDash([0.1, 0.07]);
    drawLine(ctx, x, toY(this.setpoint), x + width, toY(this.setpoint), 0.02);
    ctx.setLineDash([]);

    ctx.strokeStyle = '#2a78d6';
    ctx.lineWidth = 0.03;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for(let pH = minPH; pH <= maxPH; pH += 0.1)
    {
        const excess = this.titration(pH);
        if(excess >= minExcess && excess <= maxExcess) ctx.lineTo(toX(excess), toY(pH));
    }
    ctx.stroke();

    ctx.fillStyle = '#eb6834';
    ctx.beginPath();
    ctx.arc(toX(this.excessBase), toY(this.pH), 0.07, 0, 2*Math.PI);
    ctx.fill();
    ctx.restore();
}

Models.Neutralization.prototype.infoText = function ()
{
    return  "/* Measured pH           */ tank.pH       = " + round(this.measuredPH,2)
        + "\n/* Desired pH            */ tank.setpoint = " + round(this.setpoint,2)
        + "\n/* Simulation time [min] */ tank.T        = " + round(this.T,2)
        + (this.timeLimit < Infinity ? " / " + this.timeLimit : "")
        + "\n/* Time on target [min]  */ " + round(this.holdTimer,2) + " / " + this.holdTime
        + "\n/* Steps mastered        */ " + this.stepsCompleted + " / " + this.steps.length;
}
