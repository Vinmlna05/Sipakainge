const vertex = `
attribute vec2 point;
varying vec2 screenPosition;

void main() {
    screenPosition = point;
    gl_Position = vec4(point, 0.0, 1.0);
}
`;

const fragment = `
precision mediump float;
varying vec2 screenPosition;
uniform sampler2D panorama;
uniform vec4 camera;
uniform float aspect;
const float PI = 3.14159265;

void main() {
    float roll = camera.z;
    vec2 p = screenPosition * vec2(aspect, 1.0);
    p = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p;
    float radius = length(p);
    float angle = min(radius * camera.w, PI - 0.01);
    vec3 ray = vec3((p / max(radius, 0.0001)) * sin(angle), cos(angle));

    float pitch = camera.y;
    ray.yz = mat2(cos(pitch), -sin(pitch), sin(pitch), cos(pitch)) * ray.yz;
    float longitude = atan(ray.x, ray.z) + camera.x;
    vec2 uv = vec2(fract(0.5 + longitude / (2.0 * PI)), 0.5 - asin(clamp(ray.y, -1.0, 1.0)) / PI);
    gl_FragColor = texture2D(panorama, uv);
}
`;

function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
}

export function mountPanorama(canvas, camera) {
    const gl = canvas.getContext('webgl', {alpha: false, antialias: false, powerPreference: 'low-power'});
    if (!gl) return null;

    const program = gl.createProgram();
    const vertexShader = compile(gl, gl.VERTEX_SHADER, vertex);
    const fragmentShader = compile(gl, gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return null;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, 'point');
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(point);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const pose = gl.getUniformLocation(program, 'camera');
    const aspect = gl.getUniformLocation(program, 'aspect');
    const parent = canvas.parentElement;
    let loaded = false;

    function render() {
        if (!loaded || gl.isContextLost()) return;
        gl.uniform4f(pose, camera.yaw, camera.pitch, camera.roll, camera.lens);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function resize() {
        const {clientWidth: width, clientHeight: height} = canvas;
        if (!width || !height) return;
        const scale = Math.min(devicePixelRatio, 1.35, Math.sqrt(2200000 / (width * height)));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(aspect, Math.min(width / height, 1.72));
        render();
    }

    function useFallback() {
        loaded = false;
        parent.classList.remove('atlas-backdrop--panorama');
    }

    const dimensions = new ResizeObserver(resize);
    const image = new Image();
    image.onload = () => {
        if (gl.isContextLost() || image.width > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        loaded = true;
        resize();
        parent.classList.add('atlas-backdrop--panorama');
        dimensions.observe(canvas);
    };
    image.src = new URL('./images/makassar-panorama.webp', import.meta.url).href;
    canvas.addEventListener('webglcontextlost', useFallback);

    return {
        render,
        destroy() {
            dimensions.disconnect();
            image.onload = null;
            canvas.removeEventListener('webglcontextlost', useFallback);
            useFallback();
            gl.deleteTexture(texture);
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        },
    };
}
