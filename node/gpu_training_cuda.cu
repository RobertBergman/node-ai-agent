#include <cuda_runtime.h>
#include <cublas_v2.h>
#include <iostream>
#include <vector>
#include <random>
#include <cmath>

#define CHECK_CUDA(call) \
do { \
    cudaError_t err = call; \
    if (err != cudaSuccess) { \
        std::cerr << "CUDA error at " << __FILE__ << ":" << __LINE__ << " - " \
                  << cudaGetErrorString(err) << std::endl; \
        exit(EXIT_FAILURE); \
    } \
} while(0)

#define CHECK_CUBLAS(call) \
do { \
    cublasStatus_t err = call; \
    if (err != CUBLAS_STATUS_SUCCESS) { \
        std::cerr << "cuBLAS error at " << __FILE__ << ":" << __LINE__ << std::endl; \
        exit(EXIT_FAILURE); \
    } \
} while(0)

// Simple neural network layer forward pass
__global__ void relu_forward(float* input, float* output, int size) {
    int idx = blockIdx.x * blockDim.x + threadIdx.x;
    if (idx < size) {
        output[idx] = fmaxf(0.0f, input[idx]);
    }
}

__global__ void relu_backward(float* input, float* gradient, int size) {
    int idx = blockIdx.x * blockDim.x + threadIdx.x;
    if (idx < size) {
        gradient[idx] = (input[idx] > 0.0f) ? gradient[idx] : 0.0f;
    }
}

class SimpleNeuralNet {
private:
    int input_size, hidden_size, output_size;
    float *d_weights1, *d_weights2;
    float *d_bias1, *d_bias2;
    float *d_input, *d_hidden, *d_output;
    float *d_target, *d_loss;
    cublasHandle_t cublas_handle;
    
public:
    SimpleNeuralNet(int input_size, int hidden_size, int output_size) 
        : input_size(input_size), hidden_size(hidden_size), output_size(output_size) {
        
        // Initialize cuBLAS
        CHECK_CUBLAS(cublasCreate(&cublas_handle));
        
        size_t weights1_size = hidden_size * input_size * sizeof(float);
        size_t weights2_size = output_size * hidden_size * sizeof(float);
        size_t bias1_size = hidden_size * sizeof(float);
        size_t bias2_size = output_size * sizeof(float);
        
        // Allocate device memory
        CHECK_CUDA(cudaMalloc(&d_weights1, weights1_size));
        CHECK_CUDA(cudaMalloc(&d_weights2, weights2_size));
        CHECK_CUDA(cudaMalloc(&d_bias1, bias1_size));
        CHECK_CUDA(cudaMalloc(&d_bias2, bias2_size));
        CHECK_CUDA(cudaMalloc(&d_input, input_size * sizeof(float)));
        CHECK_CUDA(cudaMalloc(&d_hidden, hidden_size * sizeof(float)));
        CHECK_CUDA(cudaMalloc(&d_output, output_size * sizeof(float)));
        CHECK_CUDA(cudaMalloc(&d_target, output_size * sizeof(float)));
        CHECK_CUDA(cudaMalloc(&d_loss, sizeof(float)));
        
        // Initialize weights with random values
        std::random_device rd;
        std::mt19937 gen(rd());
        std::uniform_real_distribution<float> dis(-0.1f, 0.1f);
        
        std::vector<float> h_weights1(hidden_size * input_size);
        std::vector<float> h_weights2(output_size * hidden_size);
        std::vector<float> h_bias1(hidden_size);
        std::vector<float> h_bias2(output_size);
        
        for (auto& w : h_weights1) w = dis(gen);
        for (auto& w : h_weights2) w = dis(gen);
        for (auto& b : h_bias1) b = 0.0f;
        for (auto& b : h_bias2) b = 0.0f;
        
        CHECK_CUDA(cudaMemcpy(d_weights1, h_weights1.data(), weights1_size, cudaMemcpyHostToDevice));
        CHECK_CUDA(cudaMemcpy(d_weights2, h_weights2.data(), weights2_size, cudaMemcpyHostToDevice));
        CHECK_CUDA(cudaMemcpy(d_bias1, h_bias1.data(), bias1_size, cudaMemcpyHostToDevice));
        CHECK_CUDA(cudaMemcpy(d_bias2, h_bias2.data(), bias2_size, cudaMemcpyHostToDevice));
    }
    
    ~SimpleNeuralNet() {
        cudaFree(d_weights1);
        cudaFree(d_weights2);
        cudaFree(d_bias1);
        cudaFree(d_bias2);
        cudaFree(d_input);
        cudaFree(d_hidden);
        cudaFree(d_output);
        cudaFree(d_target);
        cudaFree(d_loss);
        cublasDestroy(cublas_handle);
    }
    
    void forward(const std::vector<float>& input_data) {
        // Copy input to device
        CHECK_CUDA(cudaMemcpy(d_input, input_data.data(), input_size * sizeof(float), cudaMemcpyHostToDevice));
        
        // Hidden layer: hidden = relu(input * weights1 + bias1)
        float alpha = 1.0f, beta = 1.0f;
        CHECK_CUBLAS(cublasSgemv(cublas_handle, CUBLAS_OP_T, input_size, hidden_size, 
                                &alpha, d_weights1, input_size, d_input, 1, &beta, d_hidden, 1));
        
        // Add bias
        CHECK_CUDA(cudaMemcpy(d_hidden, d_hidden, hidden_size * sizeof(float), cudaMemcpyDeviceToDevice));
        
        int blockSize = 256;
        int numBlocks = (hidden_size + blockSize - 1) / blockSize;
        relu_forward<<<numBlocks, blockSize>>>(d_hidden, d_hidden, hidden_size);
        
        // Output layer: output = hidden * weights2 + bias2
        CHECK_CUBLAS(cublasSgemv(cublas_handle, CUBLAS_OP_T, hidden_size, output_size, 
                                &alpha, d_weights2, hidden_size, d_hidden, 1, &beta, d_output, 1));
    }
    
    float compute_loss(const std::vector<float>& target_data) {
        CHECK_CUDA(cudaMemcpy(d_target, target_data.data(), output_size * sizeof(float), cudaMemcpyHostToDevice));
        
        // Simple MSE loss
        float* h_output = new float[output_size];
        float* h_target = new float[output_size];
        CHECK_CUDA(cudaMemcpy(h_output, d_output, output_size * sizeof(float), cudaMemcpyDeviceToHost));
        CHECK_CUDA(cudaMemcpy(h_target, d_target, output_size * sizeof(float), cudaMemcpyDeviceToHost));
        
        float loss = 0.0f;
        for (int i = 0; i < output_size; i++) {
            float diff = h_output[i] - h_target[i];
            loss += diff * diff;
        }
        loss /= output_size;
        
        delete[] h_output;
        delete[] h_target;
        
        return loss;
    }
    
    void train(const std::vector<std::vector<float>>& inputs, 
               const std::vector<std::vector<float>>& targets, 
               int epochs, float learning_rate) {
        
        std::cout << "Starting training on GPU..." << std::endl;
        
        for (int epoch = 0; epoch < epochs; epoch++) {
            float total_loss = 0.0f;
            
            for (size_t i = 0; i < inputs.size(); i++) {
                // Forward pass
                forward(inputs[i]);
                total_loss += compute_loss(targets[i]);
                
                // Here you would implement backward pass and weight updates
                // This is a simplified example showing forward pass and loss computation
            }
            
            if (epoch % 10 == 0) {
                std::cout << "Epoch " << epoch << ", Average Loss: " << total_loss / inputs.size() << std::endl;
            }
        }
        
        std::cout << "Training completed!" << std::endl;
    }
};

int main() {
    // Check for GPU
    int deviceCount;
    CHECK_CUDA(cudaGetDeviceCount(&deviceCount));
    
    if (deviceCount == 0) {
        std::cerr << "No CUDA-capable devices found!" << std::endl;
        return 1;
    }
    
    std::cout << "Found " << deviceCount << " CUDA device(s)" << std::endl;
    
    // Set device
    CHECK_CUDA(cudaSetDevice(0));
    
    // Create neural network
    SimpleNeuralNet net(10, 20, 5);
    
    // Generate sample training data
    std::vector<std::vector<float>> training_inputs(100, std::vector<float>(10));
    std::vector<std::vector<float>> training_targets(100, std::vector<float>(5));
    
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_real_distribution<float> dis(0.0f, 1.0f);
    
    for (auto& input : training_inputs) {
        for (auto& val : input) val = dis(gen);
    }
    
    for (auto& target : training_targets) {
        for (auto& val : target) val = dis(gen);
    }
    
    // Train the network
    net.train(training_inputs, training_targets, 100, 0.01f);
    
    return 0;
}