'use strict';
if (typeof Models === 'undefined') var Models = {};

// Gravity-drained tank with a control valve in the outlet.
//
//   area * dh/dt = inflow - valveCoefficient * valve * sqrt(h)
//
// The valve and the level sensor are first order lags. Together with the tank
// they limit the usable controller gain.
//
// One second of simulation represents one minute of process time.
// Units: m, m^3/min, min.
Models.Tank = function(params)
{
    var nVars = Object.keys(this.vars).length;
    for(var i = 0; i < nVars; i++)
    {
        var key = Object.keys(this.vars)[i];
        this[key] = (typeof params[key] == 'undefined')?this.vars[key]:params[key];
    }
    this.measuredLevel = this.level;
    this.inflow = this.inflowSteps[0];

    this.trend = new TrendPlot({
        timeWindow: 40,
        timeLabel: 'Time [min]',
        panels: [
            {title: 'Level [m]', min: 0, max: this.height, ticks: [0, this.height/2, this.height], series: [
                {key: 'level', label: 'level', color: '#2a78d6'},
                {key: 'setpoint', label: 'setpoint', color: '#52514e', dashed: true}]},
            {title: 'Valve opening', min: 0, max: 1, ticks: [0, 0.5, 1], series: [
                {key: 'valve', label: 'valve', color: '#eb6834'}]},
        ],
    });
    this.recordTrend();
}

Models.Tank.prototype.vars = 
{
    area: 1,
    height: 2,
    valveCoefficient: 1,
    valveLag: 0.5,
    sensorLag: 0.5,
    level: 1,
    measuredLevel: 1,
    setpoint: 1,
    valve: 0.5,
    valve_cmd: 0.5,
    inflow: 0.5,
    inflowSteps: [0.5], // the next step occurs when the level was on target for holdTime
    stepsCompleted: 0,
    inflowRose: false,          // direction and time of the last step
    inflowChangeTime: -Infinity,
    tolerance: 0.1,
    holdTime: 5,
    holdTimer: 0,
    T: 0,
};

Models.Tank.prototype.simulate = function (dt, controlFunc)
{
    var input = controlFunc({level:this.measuredLevel,setpoint:this.setpoint,T:this.T}); // call user controller
    if(typeof input != 'number' || isNaN(input)) throw "Error: The controlFunction must return a number.";
    this.valve_cmd = Math.max(0,Math.min(1,input)); // input limits

    integrationStep(this, ['level', 'valve', 'measuredLevel'], dt);
    this.level = Math.max(0, this.level);

    if(Math.abs(this.level - this.setpoint) < this.tolerance)
        this.holdTimer += dt;
    else
        this.holdTimer = 0;

    if(this.holdTimer > this.holdTime && !this.completed())
    {
        this.stepsCompleted++;
        if(!this.completed())
        {
            const newInflow = this.inflowSteps[this.stepsCompleted];
            this.inflowRose = newInflow > this.inflow;
            this.inflowChangeTime = this.T;
            this.inflow = newInflow;
            // Show only the direction. The inflow is not measured.
            this.trend.mark(this.T, this.inflowRose ? 'inflow up' : 'inflow down');
            this.holdTimer = 0;
        }
    }

    this.recordTrend();
}

Models.Tank.prototype.ode = function (x)
{
    return [
        (this.inflow - this.outflow(x[0], x[1])) / this.area,
        (this.valve_cmd - x[1]) / this.valveLag,
        (x[0] - x[2]) / this.sensorLag
    ];
}

Models.Tank.prototype.outflow = function (level, valve)
{
    return this.valveCoefficient * valve * Math.sqrt(Math.max(0, level));
}

// Held the setpoint at every inflow.
Models.Tank.prototype.completed = function () { return this.stepsCompleted >= this.inflowSteps.length; }

Models.Tank.prototype.overflowed = function () { return this.level >= this.height; }

Models.Tank.prototype.recordTrend = function ()
{
    this.trend.sample(this.T, {level: this.level, setpoint: this.setpoint, valve: this.valve});
}

Models.Tank.prototype.draw = function (ctx, canvas)
{
    this.drawTank(ctx);
    this.trend.draw(ctx, -3.8, -3.9, 7.4, 3.7);
}

Models.Tank.prototype.drawTank = function (ctx)
{
    const W = 1.1;               // half width
    const S = 1.9 / this.height; // drawing units per meter
    const pipe = 0.2;            // pipe diameter

    ctx.save();
    ctx.translate(-0.3, 0.3);

    // flows, line width shows the flow rate
    ctx.fillStyle = '#86b6ef';
    const inStream = pipe * Math.min(1, this.inflow);
    ctx.fillRect(-W+0.3-inStream/2, 0, inStream, 2.15+inStream/2);
    ctx.fillRect(-W-0.9, 2.15-inStream/2, 1.2, inStream);
    const outStream = pipe * Math.min(1, this.outflow(this.level, this.valve));
    ctx.fillRect(W, 0.15-outStream/2, 1.5, outStream);

    TrendPlot.text(ctx, 'inflow', -W-1.05, 2.15, 0.19, 'right', TrendPlot.INK);
    if(this.T - this.inflowChangeTime < 5)
        drawChangeHighlight(ctx, -W-1.8, 1.98, 0.85, 0.34, this.inflowRose);

    // liquid
    ctx.fillRect(-W, 0, 2*W, S * Math.min(this.level, this.height));

    // walls and pipes
    ctx.strokeStyle = '#333366';
    ctx.lineCap = 'round';
    drawLine(ctx, -W, S*this.height, -W, 0, 0.05);
    drawLine(ctx, -W, 0, W, 0, 0.05);
    drawLine(ctx, W, S*this.height, W, 0.15+pipe/2, 0.05);
    drawLine(ctx, W, 0.15+pipe/2, W+1.5, 0.15+pipe/2, 0.03);
    drawLine(ctx, W, 0.15-pipe/2, W+1.5, 0.15-pipe/2, 0.03);
    drawLine(ctx, -W-0.9, 2.15+pipe/2, -W+0.3+pipe/2, 2.15+pipe/2, 0.03);
    drawLine(ctx, -W-0.9, 2.15-pipe/2, -W+0.3-pipe/2, 2.15-pipe/2, 0.03);
    drawLine(ctx, -W+0.3+pipe/2, 2.15+pipe/2, -W+0.3+pipe/2, 2.15-pipe/2, 0.03);
    ctx.lineCap = 'butt';

    // valve
    ctx.fillStyle = '#eb6834';
    ctx.beginPath();
    ctx.moveTo(W+0.5, 0.35);
    ctx.lineTo(W+0.5, -0.05);
    ctx.lineTo(W+0.9, 0.35);
    ctx.lineTo(W+0.9, -0.05);
    ctx.closePath();
    ctx.fill();
    TrendPlot.text(ctx, Math.round(100*this.valve) + '% open', W+0.7, 0.55, 0.19, 'center', TrendPlot.INK);

    // setpoint with tolerance band
    ctx.fillStyle = 'rgba(82,81,78,0.18)';
    ctx.fillRect(-W, S*(this.setpoint-this.tolerance), 2*W, S*2*this.tolerance);
    ctx.strokeStyle = '#52514e';
    ctx.setLineDash([0.1, 0.07]);
    drawLine(ctx, -W-0.15, S*this.setpoint, W+0.15, S*this.setpoint, 0.03);
    ctx.setLineDash([]);
    TrendPlot.text(ctx, 'setpoint', W+0.25, S*this.setpoint, 0.19, 'left', TrendPlot.INK);

    if(this.overflowed())
        TrendPlot.text(ctx, 'OVERFLOW!', 0, 0.45, 0.32, 'center', '#990000');
    ctx.restore();
}

Models.Tank.prototype.infoText = function ()
{
    return  "/* Measured level [m]    */ tank.level    = " + round(this.measuredLevel,3)
        + "\n/* Desired level [m]     */ tank.setpoint = " + round(this.setpoint,3)
        + "\n/* Simulation time [min] */ tank.T        = " + round(this.T,2)
        + "\n/* Time on target [min]  */ " + round(this.holdTimer,2) + " / " + this.holdTime
        + "\n/* Inflows mastered      */ " + this.stepsCompleted + " / " + this.inflowSteps.length;
}
