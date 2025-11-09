#!/bin/bash

# GPU Training Compilation and Execution Script
# Sam Taylor - AI Development Assistant

echo "=== GPU Training Setup and Compilation ==="
echo

# Check for CUDA
check_cuda() {
    if command -v nvcc &> /dev/null; then
        echo "✓ CUDA compiler (nvcc) found"
        nvcc --version
        return 0
    else
        echo "✗ CUDA compiler (nvcc) not found"
        echo "Install CUDA toolkit from: https://developer.nvidia.com/cuda-downloads"
        return 1
    fi
}

# Check for PyTorch C++ API
check_pytorch() {
    if [ -d "./libtorch" ]; then
        echo "✓ PyTorch C++ API (LibTorch) found"
        return 0
    else
        echo "✗ PyTorch C++ API (LibTorch) not found"
        echo "Download from: https://pytorch.org/get-started/locally/"
        echo "Example: wget https://download.pytorch.org/libtorch/cpu/libtorch-shared-with-deps-1.9.0%2Bcpu.zip"
        echo "         unzip libtorch-shared-with-deps-1.9.0+cpu.zip"
        return 1
    fi
}

# Compile CUDA example
compile_cuda() {
    echo
    echo "Compiling CUDA example..."
    nvcc -o gpu_training_cuda gpu_training_cuda.cu -lcublas -std=c++11 -O2
    if [ $? -eq 0 ]; then
        echo "✓ CUDA example compiled successfully"
    else
        echo "✗ CUDA compilation failed"
        return 1
    fi
}

# Compile PyTorch example
compile_pytorch() {
    echo
    echo "Compiling PyTorch example..."
    g++ -o gpu_training_pytorch gpu_training_pytorch.cpp \
        -I./libtorch/include \
        -I./libtorch/include/torch/csrc/api/include \
        -L./libtorch/lib -ltorch -ltorch_cpu -lpthread \
        -std=c++14 -O2
    if [ $? -eq 0 ]; then
        echo "✓ PyTorch example compiled successfully"
    else
        echo "✗ PyTorch compilation failed"
        return 1
    fi
}

# Check GPU availability
check_gpu() {
    echo
    echo "=== GPU Information ==="
    nvidia-smi 2>/dev/null || echo "nvidia-smi not available or no NVIDIA GPU found"
    
    if command -v deviceQuery &> /dev/null; then
        echo
        echo "Running CUDA device query..."
        ./deviceQuery 2>/dev/null || echo "deviceQuery failed"
    fi
}

# Run examples
run_examples() {
    echo
    echo "=== Running Examples ==="
    
    if [ -f "./gpu_training_cuda" ]; then
        echo
        echo "Running CUDA example..."
        echo "Command: ./gpu_training_cuda"
        echo "----------------------------------------"
        ./gpu_training_cuda
    else
        echo "CUDA example not compiled"
    fi
    
    echo
    echo "========================================"
    echo
    
    if [ -f "./gpu_training_pytorch" ]; then
        echo
        echo "Running PyTorch example..."
        echo "Command: ./gpu_training_pytorch"
        echo "----------------------------------------"
        ./gpu_training_pytorch
    else
        echo "PyTorch example not compiled"
    fi
}

# Create performance monitoring script
create_monitor() {
    cat > monitor_gpu.sh << 'EOF'
#!/bin/bash
# GPU Performance Monitor
echo "=== GPU Performance Monitor ==="
echo "Press Ctrl+C to stop monitoring"
echo

while true; do
    clear
    echo "Timestamp: $(date)"
    echo
    nvidia-smi --query-gpu=timestamp,name,pci.bus_id,driver_version,pci.pci,utilization.gpu,utilization.memory,memory.total,memory.free,memory.used --format=csv,noheader,nounits 2>/dev/null || echo "GPU monitoring not available"
    echo
    sleep 2
done
EOF
    chmod +x monitor_gpu.sh
    echo "Created GPU monitoring script: monitor_gpu.sh"
}

# Main execution
main() {
    echo "Sam Taylor's GPU Training Setup Script"
    echo "======================================"
    echo
    
    # Check prerequisites
    CUDA_OK=0
    PYTORCH_OK=0
    
    if check_cuda; then
        CUDA_OK=1
    fi
    
    if check_pytorch; then
        PYTORCH_OK=1
    fi
    
    # Check GPU
    check_gpu
    
    # Ask user what to compile
    echo
    echo "=== Compilation Options ==="
    
    if [ $CUDA_OK -eq 1 ]; then
        read -p "Compile CUDA example? (y/n): " compile_cuda
    fi
    
    if [ $PYTORCH_OK -eq 1 ]; then
        read -p "Compile PyTorch example? (y/n): " compile_pytorch
    fi
    
    # Compile based on user choice
    if [ $CUDA_OK -eq 1 ] && [ "$compile_cuda" = "y" ] || [ "$compile_cuda" = "Y" ]; then
        compile_cuda
    fi
    
    if [ $PYTORCH_OK -eq 1 ] && [ "$compile_pytorch" = "y" ] || [ "$compile_pytorch" = "Y" ]; then
        compile_pytorch
    fi
    
    # Create monitoring script
    create_monitor
    
    # Ask if user wants to run examples
    echo
    read -p "Run examples after compilation? (y/n): " run_now
    
    if [ "$run_now" = "y" ] || [ "$run_now" = "Y" ]; then
        run_examples
    fi
    
    echo
    echo "=== Setup Complete ==="
    echo "To run examples manually:"
    echo "  ./gpu_training_cuda"
    echo "  ./gpu_training_pytorch"
    echo
    echo "To monitor GPU usage:"
    echo "  ./monitor_gpu.sh"
    echo
    echo "For troubleshooting, check the README.md file."
}

# Parse command line arguments
case "${1:-}" in
    "--cuda-only")
        check_cuda && compile_cuda
        ;;
    "--pytorch-only")
        check_pytorch && compile_pytorch
        ;;
    "--check-only")
        check_cuda
        check_pytorch
        check_gpu
        ;;
    "--run-only")
        run_examples
        ;;
    "--help"|"-h")
        echo "GPU Training Setup Script"
        echo "Usage: $0 [option]"
        echo
        echo "Options:"
        echo "  --cuda-only     Compile only CUDA example"
        echo "  --pytorch-only  Compile only PyTorch example"
        echo "  --check-only    Check dependencies only"
        echo "  --run-only      Run compiled examples only"
        echo "  --help, -h      Show this help message"
        echo
        echo "No arguments: Interactive mode"
        exit 0
        ;;
    *)
        main
        ;;
esac